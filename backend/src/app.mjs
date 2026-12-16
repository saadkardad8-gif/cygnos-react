// Serveur HTTP : routage, en-têtes de sécurité, CORS, protection CSRF, limites et toutes les routes de l'API.
import { createHash } from 'node:crypto';
import QRCode from 'qrcode';
import { cleDonneesOk, empreinteCle } from './lib/chiffrement.mjs';
import { verifierPolitique } from './lib/mdp.mjs';
import { genererCodesSecours, genererSecretTotp, urlOtpauth, verifierCodeTotp } from './lib/totp.mjs';
import { permissionsDe, peut, ROLES_ACCES } from './lib/roles.mjs';
import * as v from './validation.mjs';
import { COOKIE_SESSION, cookieEffacee, cookieSession, creerEmpreinteMotDePasse, creerJeton, empreinteCodeSecours, lireSession, verifierMotDePasse, verifierSecondFacteur } from './securite.mjs';

const LIMITE_CORPS = 64 * 1024;
const EMPREINTES_DRAPEAUX = new Set([
  '76bd9652b0e5fed46d71452aea49043a3a54b709ca32876917c87650dee8d5d6', '64ede42063292262f6565b6b0dac3b3db53c33bd6a06015cfda8cd596de58eb9',
  '72ba1f5565d0f7ac137257c47d23b31284b726c44a0e074cd04326302863e6fb', 'f994ac5dfeef70e0b5cb1de9663b64dfe0f4951024985940cd1363633674ead9',
  'cf5430a6ec173f7ff477bb864cd0e629d69011265233d69818a1cb0793a74cff'
]);
const EXEMPTEES_2FA = ['/api/admin/mon-compte', '/api/admin/moi', '/api/admin/deconnexion', '/api/admin/renouveler'];

class Refus extends Error { constructor(status, message, extra = {}) { super(message); this.status = status; this.extra = extra; } }

export function creerApp({ cfg, depot }) {
  /* ---------- Outils de requête ---------- */
  const ipDe = req => {
    if (cfg.proxys > 0) {
      const xff = String(req.headers['x-forwarded-for'] ?? '').split(',').map(s => s.trim()).filter(Boolean);
      // Chaque proxy de confiance ajoute l'adresse qu'il a vue : on prend celle ajoutée par le dernier proxy de confiance, jamais la première (falsifiable).
      const ip = xff[Math.max(0, xff.length - cfg.proxys)];
      if (ip) return ip.slice(0, 64);
    }
    return (req.socket.remoteAddress ?? 'local').slice(0, 64);
  };
  const cookies = req => Object.fromEntries(String(req.headers.cookie ?? '').split(';').map(c => c.trim().split(/=(.*)/s).slice(0, 2)).filter(([k]) => k));
  const origineAutorisee = o => cfg.origines.includes(o);
  const memeOrigine = req => { const o = req.headers.origin; if (!o) return true; try { return new URL(o).host === req.headers.host; } catch { return false; } };

  function envoyer(req, res, status, donnees, extra = {}) {
    if (res.headersSent) return;
    const corps = donnees === null ? '' : JSON.stringify(donnees);
    const entetes = {
      'Content-Type': 'application/json; charset=utf-8', 'Cache-Control': 'no-store', 'X-Content-Type-Options': 'nosniff', 'Referrer-Policy': 'no-referrer',
      'Content-Security-Policy': "default-src 'none'; frame-ancestors 'none'", 'Cross-Origin-Resource-Policy': 'same-site', 'X-Frame-Options': 'DENY',
      'Permissions-Policy': 'camera=(), microphone=(), geolocation=()', 'X-Robots-Tag': 'noindex', ...extra
    };
    if (cfg.production && (req.headers['x-forwarded-proto'] === 'https' || cfg.cookieSecurise)) entetes['Strict-Transport-Security'] = 'max-age=31536000; includeSubDomains';
    res.writeHead(status, entetes);
    res.end(corps);
  }
  async function lireCorps(req) {
    if (Number(req.headers['content-length'] ?? 0) > LIMITE_CORPS) throw new Refus(413, 'Requête trop volumineuse.');
    if (!/^application\/json\b/i.test(String(req.headers['content-type'] ?? ''))) throw new Refus(415, 'Le contenu doit être au format JSON.');
    const morceaux = []; let taille = 0;
    for await (const m of req) { taille += m.length; if (taille > LIMITE_CORPS) { req.destroy(); throw new Refus(413, 'Requête trop volumineuse.'); } morceaux.push(m); }
    try { return JSON.parse(Buffer.concat(morceaux).toString('utf8') || 'null'); } catch { throw new Refus(400, 'Le formulaire est illisible. Rechargez la page et réessayez.'); }
  }
  const valider = (schema, donnees) => {
    const r = schema.safeParse(donnees);
    if (!r.success) throw new Refus(400, 'Le formulaire contient des erreurs.', { erreurs: v.erreursParChamp(r.error) });
    return r.data;
  };
  const limiter = async (cle, max, fenetreMs) => {
    const r = await depot.compterLimite(cle, max, fenetreMs);
    if (!r.ok) throw new Refus(429, `Trop de tentatives. Réessayez dans ${Math.max(1, Math.ceil(r.secondes / 60))} minute(s).`);
  };
  const journaliser = async (req, action, cible = '', acteur = 'anonyme') => {
    try { await depot.ajouterAudit(acteur, action, cible, ipDe(req)); } catch (e) { console.error('[journal de sécurité]', e.code ?? e.message); }
  };

  /* ---------- Contexte d'authentification ---------- */
  async function exiger(req, permission) {
    if (!memeOrigine(req) && !origineAutorisee(req.headers.origin) && !['GET', 'HEAD'].includes(req.method)) throw new Refus(403, 'Requête refusée : origine non autorisée.');
    const site = req.headers['sec-fetch-site'];
    if (!['GET', 'HEAD'].includes(req.method) && site && site !== 'same-origin' && site !== 'none') throw new Refus(403, 'Requête refusée : origine non autorisée.');
    const session = await lireSession(cookies(req)[COOKIE_SESSION], depot);
    if (!session) throw new Refus(401, 'Votre session a expiré. Reconnectez-vous.');
    const chemin = new URL(req.url, 'http://x').pathname;
    if (cfg.deuxFaObligatoire && !session.totpActif && !EXEMPTEES_2FA.some(p => chemin === p || chemin.startsWith(p + '/')))
      throw new Refus(403, 'Activez la double authentification dans « Mon compte » pour continuer.', { deuxfa_requise: true });
    if (permission && !peut(session.role, permission)) { await journaliser(req, 'acces_refuse', permission, session.compteId); throw new Refus(403, 'Votre rôle ne permet pas cette action.'); }
    return session;
  }
  async function construireMoi(session) {
    const compte = await depot.lireCompteParId(session.compteId);
    return {
      id: session.compteId, nom: compte?.nom ?? '', identifiant: session.identifiant, email: compte?.email ?? '', fonction: compte?.fonction ?? '',
      roleAcces: session.role, roleLibelle: ROLES_ACCES[session.role], permissions: permissionsDe(session.role),
      totpActif: !!compte?.totpActif, codesSecours: compte ? await depot.compterCodesSecours(compte.id) : 0,
      deuxfaRequise: cfg.deuxFaObligatoire && !session.totpActif
    };
  }

  /* ---------- Routes ---------- */
  // Chaque route : [méthode, chemin (motif), gestionnaire({ req, res, params, ip, corps, session })]. `admin: permission|true` impose une session.
  const routes = [];
  const route = (methode, motif, options, gestionnaire) => routes.push({ methode, motif: new RegExp(`^${motif.replace(/:id/g, '([0-9a-fA-F-]{36})')}$`), ...options, gestionnaire });
  const crud = (nom, cle, permission, schema, lister, creer, modifier, supprimer) => {
    route('GET', `/api/admin/${cle}`, { admin: permission }, async () => ({ donnees: { [cle]: await lister() } }));
    route('POST', `/api/admin/${cle}`, { admin: permission, corps: true }, async ({ req, corps, session }) => {
      const id = await creer(valider(schema, corps), session.identifiant);
      await journaliser(req, `${nom}_cree`, id, session.compteId);
      return { status: 201, donnees: { id } };
    });
    route('PUT', `/api/admin/${cle}/:id`, { admin: permission, corps: true }, async ({ req, params, corps, session }) => {
      if (!(await modifier(params[0], valider(schema, corps)))) throw new Refus(404, 'Élément introuvable.');
      await journaliser(req, `${nom}_modifie`, params[0], session.compteId);
      return { donnees: { ok: true } };
    });
    route('DELETE', `/api/admin/${cle}/:id`, { admin: permission }, async ({ req, params, session }) => {
      if (!(await supprimer(params[0]))) throw new Refus(404, 'Élément introuvable.');
      await journaliser(req, `${nom}_supprime`, params[0], session.compteId);
      return { donnees: { ok: true } };
    });
  };

  /* --- Public --- */
  route('GET', '/api/sante', { public: true }, async () => {
    try { await depot.ping(); return { donnees: { ok: true, base: 'sqlserver' } }; } catch { throw new Refus(503, 'Base de données indisponible.'); }
  });
  route('GET', '/api/vitrine', { public: true, cors: true }, async () => ({
    donnees: { actualites: await depot.listerActualites(true, 6), evenements: await depot.listerEvenements(), equipe: await depot.listerEquipe(), ressources: await depot.listerRessources() }
  }));
  route('POST', '/api/contact', { public: true, cors: true, corps: true }, async ({ ip, corps }) => {
    if (!cleDonneesOk()) throw new Refus(503, 'Le site n’est pas encore configuré pour recevoir des messages. Réessayez plus tard.');
    await limiter(`contact:${ip}`, 5, 3600_000).catch(() => { throw new Refus(429, 'Trop de messages envoyés depuis cette connexion. Réessayez plus tard.'); });
    await limiter('contact:global', 200, 3600_000).catch(() => { throw new Refus(429, 'Le site reçoit beaucoup de demandes en ce moment. Réessayez dans un moment.'); });
    const d = valider(v.contactSchema, corps);
    if (d.site) return { status: 201, donnees: { ok: true } };          // robot : on fait semblant d'accepter
    await depot.ajouterMessage(d);
    return { status: 201, donnees: { ok: true } };
  });
  route('POST', '/api/candidatures', { public: true, cors: true, corps: true }, async ({ ip, corps }) => {
    if (!cleDonneesOk()) throw new Refus(503, 'Le site n’est pas encore configuré pour recevoir des candidatures. Réessayez plus tard.');
    await limiter(`candidature:${ip}`, 3, 3600_000).catch(() => { throw new Refus(429, 'Trop de candidatures envoyées depuis cette connexion. Réessayez plus tard.'); });
    await limiter('candidature:global', 100, 3600_000).catch(() => { throw new Refus(429, 'Le site reçoit beaucoup de demandes en ce moment. Réessayez dans un moment.'); });
    const d = valider(v.candidatureSchema, corps);
    if (d.site) return { status: 201, donnees: { ok: true } };
    const r = await depot.ajouterCandidature(d);
    // Réponse identique pour un doublon : on ne révèle pas si une adresse e-mail est déjà inscrite.
    if (r.etat === 'ok' && d.question) await depot.ajouterMessage({ nom: d.nom, email: d.email, sujet: 'Question jointe à ma candidature', message: d.question.length >= 20 ? d.question : `${d.question} (question jointe à une candidature)` });
    return { status: 201, donnees: { ok: true } };
  });
  route('GET', '/api/chasse/classement', { public: true, cors: true }, async () => ({ donnees: { classement: await depot.classementChasse(20) } }));
  route('POST', '/api/chasse/score', { public: true, cors: true, corps: true }, async ({ ip, corps }) => {
    await limiter(`chasse:${ip}`, 20, 3600_000);
    const d = valider(v.chasseSchema, corps);
    if (d.site) return { donnees: { ok: true } };
    const valides = new Set();
    for (const f of d.drapeaux) { const h = createHash('sha256').update(f.trim()).digest('hex'); if (EMPREINTES_DRAPEAUX.has(h)) valides.add(h); }
    if (valides.size === 0) throw new Refus(400, 'Aucun drapeau valide : trouvez-en au moins un avant de publier votre score.');
    try { return { donnees: { ok: true, nb: await depot.enregistrerChasse(d.pseudo, valides.size) } }; }
    catch (e) { throw e; }
  });
  route('POST', '/api/visite', { public: true, cors: true }, async ({ ip }) => {
    if ((await depot.compterLimite(`visite:${ip}`, 30, 3600_000)).ok) await depot.compterVisite(depot.aujourdhuiMaroc());
    return { status: 204, donnees: null };
  });

  /* --- Administration : connexion et compte --- */
  route('POST', '/api/admin/connexion', { corps: true, ouverte: true }, async ({ req, ip, corps }) => {
    if (!cleDonneesOk() || !process.env.SESSION_SECRET) throw new Refus(503, 'L’administration n’est pas configurée. Lancez « npm run preparer ».');
    await limiter(`login:${ip}`, 5, 15 * 60_000);
    const cleIp = empreinteCle('echec-ip', ip);
    if ((await depot.compterEchecsConnexion(cleIp, 900)) >= 10) { await journaliser(req, 'connexion_bloquee'); throw new Refus(429, 'Trop d’échecs depuis cette connexion. Réessayez dans 15 minutes.'); }
    if ((await depot.compterComptesAdmin()) === 0) throw new Refus(403, 'Aucun compte n’existe encore. Créez le premier avec « npm run creer-admin » sur le serveur.');
    const d = valider(v.connexionSchema, corps);
    const identifiant = d.identifiant.toLocaleLowerCase('fr');
    const cleCompte = empreinteCle('echec-compte', identifiant);
    const cleAppareil = empreinteCle('echec-compte-ip', `${identifiant}|${ip}`);
    // Deux plafonds : par compte ET appareil (5), qui n'enferme pas le vrai propriétaire quand un inconnu s'acharne depuis ailleurs, et par compte (25) contre les attaques réparties.
    if ((await depot.compterEchecsConnexion(cleAppareil, 900)) >= 5) { await journaliser(req, 'connexion_bloquee'); throw new Refus(429, 'Trop d’échecs pour ce compte depuis cet appareil. Réessayez dans 15 minutes.'); }
    if ((await depot.compterEchecsConnexion(cleCompte, 900)) >= 25) { await journaliser(req, 'connexion_bloquee'); throw new Refus(429, 'Trop d’échecs pour ce compte. Réessayez dans 15 minutes.'); }
    const compte = await depot.lireCompteParIdentifiant(d.identifiant);
    const echec = async (action, cible) => { await Promise.all([depot.noterEchecConnexion(cleIp), depot.noterEchecConnexion(cleCompte), depot.noterEchecConnexion(cleAppareil)]); await journaliser(req, action, cible); };
    if (!(await verifierMotDePasse(compte, d.motDePasse))) { await echec('connexion_echec', compte?.id ?? ''); throw new Refus(401, 'E-mail ou mot de passe incorrect.'); }
    if (compte.totpActif) {
      if (!d.code) return { donnees: { code_requis: true } };      // mot de passe correct : on demande le second facteur, sans ouvrir de session
      if (!(await verifierSecondFacteur(depot, compte.id, d.code))) { await echec('connexion_2fa_echec', compte.id); throw new Refus(401, 'Code incorrect ou déjà utilisé.', { code_requis: true }); }
    }
    await Promise.all([depot.effacerEchecsConnexion(cleCompte), depot.effacerEchecsConnexion(cleAppareil), depot.effacerEchecsConnexion(cleIp), depot.effacerLimite(`login:${ip}`)]);
    await journaliser(req, 'connexion_reussie', compte.id, compte.id);
    return { donnees: { ok: true }, entetes: { 'Set-Cookie': cookieSession(cfg, creerJeton(compte.id, compte.versionSession, d.souvenir === true), d.souvenir === true) } };
  });
  route('POST', '/api/admin/deconnexion', { ouverte: true, corps: false }, async ({ req }) => {
    await journaliser(req, 'deconnexion');
    return { donnees: { ok: true }, entetes: { 'Set-Cookie': cookieEffacee(cfg) } };
  });
  route('GET', '/api/admin/moi', { admin: true }, async ({ session }) => ({ donnees: { moi: await construireMoi(session) } }));
  route('POST', '/api/admin/renouveler', { admin: true }, async ({ session }) => {
    if (!session.souvenir) return { donnees: { ok: true, renouvelee: false } };
    const c = await depot.lireSessionCompte(session.compteId);
    return { donnees: { ok: true, renouvelee: true }, entetes: { 'Set-Cookie': cookieSession(cfg, creerJeton(session.compteId, c.versionSession, true), true) } };
  });
  route('GET', '/api/admin/mon-compte/connexions', { admin: true }, async ({ session }) => ({ donnees: await depot.resumeConnexions(session.compteId) }));
  route('POST', '/api/admin/mon-compte/sessions', { admin: true }, async ({ req, session }) => {
    const version = await depot.invaliderSessions(session.compteId);
    await journaliser(req, 'sessions_fermees', session.compteId, session.compteId);
    return { donnees: { ok: true }, entetes: { 'Set-Cookie': cookieSession(cfg, creerJeton(session.compteId, version, session.souvenir), session.souvenir) } };
  });
  route('POST', '/api/admin/mon-compte/mot-de-passe', { admin: true, corps: true }, async ({ req, corps, session }) => {
    const compte = await depot.lireCompteParId(session.compteId);
    if (!compte) throw new Refus(404, 'Compte introuvable.');
    const cleCompte = empreinteCle('echec-compte', compte.identifiant.toLocaleLowerCase('fr'));
    if ((await depot.compterEchecsConnexion(cleCompte, 900)) >= 5) throw new Refus(429, 'Trop d’échecs pour ce compte. Réessayez dans 15 minutes.');
    const r = v.motDePasseSchema.safeParse(corps);
    if (!r.success) throw new Refus(400, r.error.issues[0]?.message ?? 'Saisissez votre mot de passe actuel et un nouveau mot de passe d’au moins 14 caractères.');
    const probleme = verifierPolitique(r.data.nouveau, [compte.nom, compte.email]);
    if (probleme) throw new Refus(400, probleme);
    if (r.data.actuel === r.data.nouveau) throw new Refus(400, 'Le nouveau mot de passe doit être différent de l’ancien.');
    if (!(await verifierMotDePasse(compte, r.data.actuel))) { await depot.noterEchecConnexion(cleCompte); await journaliser(req, 'mot_de_passe_echec', compte.id, compte.id); throw new Refus(401, 'Le mot de passe actuel est incorrect.'); }
    await depot.effacerEchecsConnexion(cleCompte);
    const { sel, empreinte } = await creerEmpreinteMotDePasse(r.data.nouveau);
    const version = await depot.definirMotDePasse(compte.id, sel, empreinte);
    await journaliser(req, 'mot_de_passe_change', compte.id, compte.id);
    return { donnees: { ok: true }, entetes: { 'Set-Cookie': cookieSession(cfg, creerJeton(compte.id, version, session.souvenir), session.souvenir) } };
  });
  route('POST', '/api/admin/mon-compte/2fa', { admin: true, corps: true }, async ({ req, corps, session }) => {
    const compte = await depot.lireCompteParId(session.compteId);
    if (!compte) throw new Refus(404, 'Compte introuvable.');
    await limiter(`2fa:${compte.id}`, 10, 15 * 60_000);
    const r = v.deuxFaSchema.safeParse(corps);
    if (!r.success) throw new Refus(400, 'Demande invalide.');
    if (r.data.action === 'preparer') {
      if (compte.totpActif) throw new Refus(409, 'La double authentification est déjà activée.');
      // Un secret déjà préparé mais non confirmé est réutilisé : recharger la page ne doit pas invalider le QR code déjà scanné.
      const attente = await depot.lireSecretTotp(compte.id);
      const secret = attente && !attente.actif ? attente.secret : genererSecretTotp();
      if (!attente || attente.actif) await depot.preparerTotp(compte.id, secret);
      const qr = await QRCode.toDataURL(urlOtpauth(compte.identifiant, secret), { margin: 1, width: 220, color: { dark: '#07130a', light: '#ffffff' } });
      return { donnees: { secret: secret.match(/.{1,4}/g).join(' '), qr } };
    }
    if (r.data.action === 'activer') {
      if (compte.totpActif) throw new Refus(409, 'La double authentification est déjà activée.');
      const t = await depot.lireSecretTotp(compte.id);
      if (!t) throw new Refus(409, 'Générez d’abord un code QR.');
      const pas = verifierCodeTotp(t.secret, r.data.code, 0);
      if (pas === null) { await journaliser(req, '2fa_activation_echec', compte.id, compte.id); throw new Refus(400, 'Code incorrect. Vérifiez l’heure de votre téléphone et réessayez.'); }
      const codes = genererCodesSecours(8);
      await depot.activerTotp(compte.id, pas, codes.map(c => empreinteCodeSecours(compte.id, c)));
      await journaliser(req, '2fa_activee', compte.id, compte.id);
      return { donnees: { ok: true, codesSecours: codes } };       // affichés une seule fois : seule leur empreinte est conservée
    }
    if (!compte.totpActif) throw new Refus(409, 'La double authentification n’est pas activée.');
    if (!(await verifierMotDePasse(compte, r.data.motDePasse))) { await journaliser(req, '2fa_desactivation_echec', compte.id, compte.id); throw new Refus(401, 'Mot de passe incorrect.'); }
    if (!(await verifierSecondFacteur(depot, compte.id, r.data.code))) { await journaliser(req, '2fa_desactivation_echec', compte.id, compte.id); throw new Refus(401, 'Code incorrect ou déjà utilisé.'); }
    await depot.desactiverTotp(compte.id);
    await journaliser(req, '2fa_desactivee', compte.id, compte.id);
    return { donnees: { ok: true } };
  });

  /* --- Administration : contenu --- */
  route('GET', '/api/admin/statistiques', { admin: true }, async () => ({ donnees: await depot.statistiquesParJour(14) }));
  route('DELETE', '/api/admin/statistiques', { admin: 'parametres' }, async ({ req, session }) => {
    const jours = await depot.reinitialiserVisites(); await journaliser(req, 'visites_reinitialisees', String(jours), session.compteId);
    return { donnees: { ok: true, jours } };
  });
  route('GET', '/api/admin/candidatures', { admin: 'candidatures' }, async ({ req }) => {
    try { const n = await depot.purgerCandidaturesRefusees(); if (n > 0) await journaliser(req, 'candidatures_refusees_purgees', String(n), 'systeme'); } catch (e) { console.error('[purge]', e.code ?? e.message); }
    return { donnees: { candidatures: await depot.listerCandidatures() } };
  });
  route('DELETE', '/api/admin/candidatures', { admin: 'candidatures', corps: true }, async ({ req, corps, session }) => {
    if (corps?.confirmer !== true) throw new Refus(400, 'Confirmation manquante.');
    const supprimees = await depot.supprimerToutesCandidatures(); await journaliser(req, 'candidatures_purgees', String(supprimees), session.compteId);
    return { donnees: { supprimees } };
  });
  route('PATCH', '/api/admin/candidatures/:id', { admin: 'candidatures', corps: true }, async ({ req, params, corps, session }) => {
    const d = v.statutSchema.safeParse(corps); if (!d.success) throw new Refus(400, 'Statut inconnu.');
    if (!(await depot.changerStatut(params[0], d.data.statut))) throw new Refus(404, 'Candidature introuvable.');
    await journaliser(req, `candidature_${d.data.statut}`, params[0], session.compteId);
    return { donnees: { ok: true } };
  });
  route('DELETE', '/api/admin/candidatures/:id', { admin: 'candidatures' }, async ({ req, params, session }) => {
    if (!(await depot.supprimerCandidature(params[0]))) throw new Refus(404, 'Candidature introuvable.');
    await journaliser(req, 'candidature_supprimee', params[0], session.compteId);
    return { donnees: { ok: true } };
  });
  route('GET', '/api/admin/messages', { admin: 'messages' }, async () => ({ donnees: { messages: await depot.listerMessages() } }));
  route('PATCH', '/api/admin/messages/:id', { admin: 'messages', corps: true }, async ({ params, corps }) => {
    const d = v.luSchema.safeParse(corps); if (!d.success) throw new Refus(400, 'Demande invalide.');
    if (!(await depot.marquerMessage(params[0], d.data.lu))) throw new Refus(404, 'Message introuvable.');
    return { donnees: { ok: true } };
  });
  route('DELETE', '/api/admin/messages/:id', { admin: 'messages' }, async ({ req, params, session }) => {
    if (!(await depot.supprimerMessage(params[0]))) throw new Refus(404, 'Message introuvable.');
    await journaliser(req, 'message_supprime', params[0], session.compteId);
    return { donnees: { ok: true } };
  });
  crud('evenement', 'evenements', 'evenements', v.evenementSchema, depot.listerEvenements, d => depot.creerEvenement(d), depot.modifierEvenement, depot.supprimerEvenement);
  crud('membre', 'equipe', 'equipe', v.membreSchema, depot.listerEquipe, d => depot.creerMembre(d), depot.modifierMembre, depot.supprimerMembre);
  crud('actualite', 'actualites', 'actualites', v.actualiteSchema, () => depot.listerActualites(false), (d, auteur) => depot.creerActualite(d, auteur), depot.modifierActualite, depot.supprimerActualite);
  crud('ressource', 'ressources', 'ressources', v.ressourceSchema, depot.listerRessources, d => depot.creerRessource(d), depot.modifierRessource, depot.supprimerRessource);
  route('GET', '/api/admin/journal', { admin: 'parametres' }, async ({ url }) =>
    ({ donnees: { evenements: url.searchParams.get('export') === '1' ? await depot.toutLeJournal() : await depot.derniersEvenementsAudit(25), integrite: await depot.verifierJournal() } }));
  route('POST', '/api/admin/journal', { admin: 'parametres', corps: true }, async () => { throw new Refus(403, 'Avec SQL Server, le journal de sécurité est en ajout seul : il ne peut pas être effacé (c’est voulu).'); });
  route('GET', '/api/admin/chasse', { admin: 'parametres' }, async () => ({ donnees: { joueurs: await depot.listerChasse() } }));
  route('DELETE', '/api/admin/chasse/:id', { admin: 'parametres' }, async ({ req, params, session }) => {
    if (!(await depot.supprimerJoueurChasse(params[0]))) throw new Refus(404, 'Joueur introuvable.');
    await journaliser(req, 'chasse_joueur_supprime', params[0], session.compteId);
    return { donnees: { ok: true } };
  });

  /* ---------- Répartiteur ---------- */
  return async function gerer(req, res) {
    const url = new URL(req.url ?? '/', 'http://x');
    const origine = req.headers.origin;
    try {
      if (!url.pathname.startsWith('/api/')) return envoyer(req, res, 404, { erreur: 'Introuvable.' });
      const methode = req.method === 'HEAD' ? 'GET' : req.method;
      const candidates = routes.filter(r => r.motif.test(url.pathname));
      // CORS : seulement pour les routes publiques et les origines de la liste blanche. Jamais d'identifiants cross-origin.
      const cors = {};
      const publiques = candidates.filter(r => r.cors);
      if (origine && publiques.length && origineAutorisee(origine)) { cors['Access-Control-Allow-Origin'] = origine; cors.Vary = 'Origin'; }
      if (req.method === 'OPTIONS') {
        if (cors['Access-Control-Allow-Origin']) Object.assign(cors, { 'Access-Control-Allow-Methods': 'GET, POST', 'Access-Control-Allow-Headers': 'Content-Type', 'Access-Control-Max-Age': '600' });
        return envoyer(req, res, 204, null, cors);
      }
      const cible = candidates.find(r => r.methode === methode);
      if (!cible) return envoyer(req, res, candidates.length ? 405 : 404, { erreur: candidates.length ? 'Méthode non autorisée.' : 'Introuvable.' }, cors);

      const ecriture = !['GET', 'HEAD'].includes(methode);
      if (ecriture && !cible.public) {
        if (!memeOrigine(req) && !origineAutorisee(origine ?? '')) throw new Refus(403, 'Requête refusée : origine non autorisée.');
        const site = req.headers['sec-fetch-site']; if (site && site !== 'same-origin' && site !== 'none') throw new Refus(403, 'Requête refusée : origine non autorisée.');
      } else if (ecriture && cible.public && origine && !memeOrigine(req) && !origineAutorisee(origine)) throw new Refus(403, 'Requête refusée : origine non autorisée.');

      const ctx = { req, res, url, ip: ipDe(req), params: url.pathname.match(cible.motif).slice(1), corps: null, session: null };
      if (cible.admin) ctx.session = await exiger(req, cible.admin === true ? undefined : cible.admin);
      if (cible.corps) ctx.corps = await lireCorps(req);
      const r = await cible.gestionnaire(ctx);
      return envoyer(req, res, r.status ?? 200, r.donnees, { ...cors, ...(r.entetes ?? {}) });
    } catch (e) {
      if (e instanceof Refus) return envoyer(req, res, e.status, { erreur: e.message, ...e.extra });
      console.error('[erreur]', req.method, url.pathname, e.code ?? e.name, e.message?.slice(0, 200));   // jamais le contenu de la requête
      return envoyer(req, res, 500, { erreur: 'Erreur interne. Réessayez dans un moment.' });
    }
  };
}
