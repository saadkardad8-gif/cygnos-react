// Test d'intégration complet contre un VRAI SQL Server (base jetable). Usage : SQL_BASE=cygnos_test node test/integration.mjs
// Crée un compte de test au mot de passe aléatoire (jamais affiché), parcourt toute l'API, puis le supprime.
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';
import { charger, problemes } from '../src/config.mjs';
import { fermer, ouvrir, requete } from '../src/bd.mjs';
import * as depot from '../src/depot.mjs';
import { creerApp } from '../src/app.mjs';
import { creerEmpreinteMotDePasse } from '../src/securite.mjs';
import { codePourPas, pasCourant } from '../src/lib/totp.mjs';

process.env.COOKIE_SECURISE = '0';
const cfg = charger(); cfg.cookieSecurise = false;
const p = problemes(cfg); if (p.length) { console.error(p.join('\n')); process.exit(1); }
if (!/test/i.test(cfg.sql.base)) { console.error('Refus : ce test ne tourne que sur une base dont le nom contient « test ».'); process.exit(1); }
await ouvrir(cfg.sql);
const srv = createServer(creerApp({ cfg, depot })); await new Promise(ok => srv.listen(0, '127.0.0.1', ok));
const base = `http://127.0.0.1:${srv.address().port}`;
let ok = 0, ko = 0; const verif = (b, t, plus = '') => { if (b) ok++; else { ko++; console.log(`ÉCHEC  ${t} ${plus}`); } };
let cookie = '';
const api = async (m, c, json, extra = {}) => {
  const r = await fetch(base + c, { method: m, headers: { 'Content-Type': 'application/json', ...(cookie ? { Cookie: cookie } : {}), ...extra }, body: json === undefined ? undefined : JSON.stringify(json) });
  const sc = r.headers.get('set-cookie'); if (sc) cookie = sc.split(';')[0];
  let d = null; try { d = await r.json(); } catch { /* pas de corps */ }
  return { s: r.status, d };
};
const mdp = 'T' + randomBytes(18).toString('base64url') + '!9z';
try {
  const { sel, empreinte } = await creerEmpreinteMotDePasse(mdp);
  const idCompte = await depot.creerCompteAdmin({ identifiant: 'Testeur Integration', nom: 'Testeur Integration', fonction: 'Test', email: 'integration@test.local', sel, empreinte, roleAcces: 'encadrant' });
  verif(!!idCompte, 'création du compte');

  let r = await api('POST', '/api/admin/connexion', { identifiant: 'integration@test.local', motDePasse: 'mauvais-mauvais-mauvais' }); verif(r.s === 401, 'mauvais mot de passe refusé', r.s);
  r = await api('POST', '/api/admin/connexion', { identifiant: 'integration@test.local', motDePasse: mdp }); verif(r.s === 200 && cookie, 'connexion', JSON.stringify(r));
  r = await api('GET', '/api/admin/candidatures'); verif(r.s === 403 && r.d?.deuxfa_requise, '2FA exigée avant tout accès', r.s);
  r = await api('GET', '/api/admin/moi'); verif(r.s === 200 && r.d?.moi?.deuxfaRequise === true, 'moi reste accessible pour activer la 2FA', r.s);
  // 2FA
  r = await api('POST', '/api/admin/mon-compte/2fa', { action: 'preparer' }); verif(r.s === 200 && r.d?.secret && r.d?.qr?.startsWith('data:image/png'), '2FA préparer', JSON.stringify(r).slice(0, 120));
  const secret = (r.d?.secret ?? '').replaceAll(' ', '');
  const r2 = await api('POST', '/api/admin/mon-compte/2fa', { action: 'preparer' }); verif((r2.d?.secret ?? '').replaceAll(' ', '') === secret, '2FA préparer réutilise le secret');
  r = await api('POST', '/api/admin/mon-compte/2fa', { action: 'activer', code: '000000' }); verif(r.s === 400, '2FA mauvais code refusé', r.s);
  r = await api('POST', '/api/admin/mon-compte/2fa', { action: 'activer', code: codePourPas(secret, pasCourant()) }); verif(r.s === 200 && r.d?.codesSecours?.length === 8, '2FA activée + 8 codes', JSON.stringify(r));
  const codesSecours = r.d?.codesSecours ?? [];
  r = await api('GET', '/api/admin/moi'); verif(r.s === 200 && r.d?.moi?.totpActif === true && r.d.moi.permissions?.length > 0, 'moi', JSON.stringify(r).slice(0, 150));
  // reconnexion avec 2FA
  cookie = ''; r = await api('POST', '/api/admin/connexion', { identifiant: 'integration@test.local', motDePasse: mdp }); verif(r.d?.code_requis === true && !cookie, 'connexion : code requis');
  r = await api('POST', '/api/admin/connexion', { identifiant: 'integration@test.local', motDePasse: mdp, code: codesSecours[0] }); verif(r.s === 200 && cookie, 'connexion avec code de secours', JSON.stringify(r));
  const reutil = await api('POST', '/api/admin/connexion', { identifiant: 'integration@test.local', motDePasse: mdp, code: codesSecours[0] }); verif(reutil.s === 401, 'code de secours à usage unique', reutil.s);
  r = await api('GET', '/api/admin/mon-compte/connexions'); verif(r.s === 200, 'connexions récentes', r.s);

  // Contenu : CRUD
  const crud = async (cle, corps, modif, champ) => {
    let x = await api('POST', `/api/admin/${cle}`, corps); verif(x.s === 201 && x.d?.id, `${cle} créer`, JSON.stringify(x));
    const id = x.d?.id;
    x = await api('GET', `/api/admin/${cle}`); verif(x.s === 200 && x.d?.[cle]?.some(e => e.id === id), `${cle} lister`, JSON.stringify(x).slice(0, 200));
    x = await api('PUT', `/api/admin/${cle}/${id}`, { ...corps, ...modif }); verif(x.s === 200, `${cle} modifier`, JSON.stringify(x));
    x = await api('GET', `/api/admin/${cle}`); verif(x.d?.[cle]?.find(e => e.id === id)?.[champ] === modif[champ], `${cle} modification enregistrée`);
    return id;
  };
  const idEvt = await crud('evenements', { titre: 'Atelier test', type: 'Atelier', date: '2027-03-01', lieu: 'Salle 1', description: 'd', places: 20 }, { titre: 'Atelier modifié' }, 'titre');
  const idEq = await crud('equipe', { prenom: 'Aya', nom: 'Test', role: 'Présidente', email: '', presentation: 'p' }, { role: 'Vice-présidente' }, 'role');
  const idAct = await crud('actualites', { titre: 'Bienvenue au club', contenu: 'Texte de test assez long.', publie: true }, { titre: 'Bienvenue modifié' }, 'titre');
  const idRes = await crud('ressources', { titre: 'Ressource test', url: 'https://example.com/x', categorie: 'web', type: 'Cours', niveau: 'debutant', description: '' }, { titre: 'Ressource modifiée' }, 'titre');
  r = await api('POST', '/api/admin/evenements', { titre: 'x', type: 'Inconnu' }); verif(r.s === 400 && r.d?.erreurs?.titre, 'validation → 400 avec erreurs par champ', JSON.stringify(r));
  cookie = cookie; const vitrine = await fetch(base + '/api/vitrine').then(x => x.json());
  verif(vitrine.evenements.length === 1 && vitrine.equipe.length === 1 && vitrine.actualites.length === 1 && vitrine.ressources.length === 1, 'vitrine publique', JSON.stringify(vitrine).slice(0, 200));

  // Candidature + contact (public) puis admin
  const cand = { nom: 'Yassine Alaoui', email: 'yassine@exemple.com', telephone: '06 12 34 56 78', campus: 'Casablanca', filiere: 'Réseaux', annee: '2e année', niveau: 'debutant', motivation: 'Je souhaite rejoindre le club pour apprendre la cybersécurité.', domaines: ['web', 'crypto'], question: 'Quand est la prochaine réunion ?', consent: true };
  const pub = (c, j) => fetch(base + c, { method: 'POST', headers: { 'Content-Type': 'application/json' }, body: JSON.stringify(j) });
  let pr = await pub('/api/candidatures', cand); verif(pr.status === 201, 'candidature publique', pr.status);
  pr = await pub('/api/candidatures', cand); verif(pr.status === 201, 'doublon : même réponse (pas de fuite)', pr.status);
  pr = await pub('/api/contact', { nom: 'Sara', email: 'sara@exemple.com', sujet: 'Bonjour', message: 'Je voudrais plus d’informations sur le club.', consent: true }); verif(pr.status === 201, 'contact public', pr.status);
  r = await api('GET', '/api/admin/candidatures'); const lst = r.d?.candidatures ?? [];
  verif(lst.length === 1 && lst[0].nom === 'Yassine Alaoui' && lst[0].email === 'yassine@exemple.com' && lst[0].domaines?.length === 2, 'candidature lue et déchiffrée (1 seule malgré le doublon)', JSON.stringify(r).slice(0, 300));
  r = await api('PATCH', `/api/admin/candidatures/${lst[0]?.id}`, { statut: 'acceptee' }); verif(r.s === 200, 'candidature → acceptée', JSON.stringify(r));
  r = await api('GET', '/api/admin/messages'); const msgs = r.d?.messages ?? [];
  verif(msgs.length === 2 && msgs.some(m => m.nom === 'Sara' && m.message.includes('informations')), 'messages lus et déchiffrés (contact + question jointe)', JSON.stringify(r).slice(0, 300));
  r = await api('PATCH', `/api/admin/messages/${msgs[0]?.id}`, { lu: true }); verif(r.s === 200, 'message → lu', JSON.stringify(r));
  for (const m of msgs) await api('DELETE', `/api/admin/messages/${m.id}`);
  r = await api('DELETE', `/api/admin/candidatures/${lst[0]?.id}`); verif(r.s === 200, 'candidature supprimée', JSON.stringify(r));
  r = await api('DELETE', '/api/admin/candidatures', {}); verif(r.s === 400, 'suppression totale sans confirmation refusée', r.s);

  // Chasse
  pr = await pub('/api/chasse/score', { pseudo: 'testeur_01', drapeaux: ['CYGNOS{console_ouverte}', 'CYGNOS{faux}'] }); verif(pr.status === 200, 'chasse : score', pr.status);
  const cl = await fetch(base + '/api/chasse/classement').then(x => x.json()); verif(cl.classement?.[0]?.pseudo === 'testeur_01' && cl.classement[0].nb === 1, 'chasse : classement', JSON.stringify(cl));
  r = await api('GET', '/api/admin/chasse'); verif(r.d?.joueurs?.length === 1, 'chasse : liste admin', JSON.stringify(r));
  r = await api('DELETE', `/api/admin/chasse/${r.d?.joueurs?.[0]?.id}`); verif(r.s === 200, 'chasse : joueur supprimé', JSON.stringify(r));

  // Stats, journal, compte
  await fetch(base + '/api/visite', { method: 'POST' });
  r = await api('GET', '/api/admin/statistiques'); verif(r.s === 200 && 'visites' in (r.d ?? {}), 'statistiques', JSON.stringify(r).slice(0, 200));
  r = await api('GET', '/api/admin/journal'); verif(r.s === 200 && r.d?.integrite?.ok === true && r.d.evenements.length > 5, 'journal : chaîne intacte', JSON.stringify(r.d?.integrite));
  r = await api('POST', '/api/admin/journal', {}); verif(r.s === 403, 'journal : effacement refusé', r.s);
  r = await api('POST', '/api/admin/mon-compte/mot-de-passe', { actuel: mdp, nouveau: 'court' }); verif(r.s === 400, 'mot de passe trop court refusé', r.s);
  const nouveau = 'N' + randomBytes(18).toString('base64url') + '!7q';
  r = await api('POST', '/api/admin/mon-compte/mot-de-passe', { actuel: mdp, nouveau }); verif(r.s === 200, 'changement de mot de passe', JSON.stringify(r));
  r = await api('GET', '/api/admin/moi'); verif(r.s === 200, 'session conservée après changement', r.s);
  const ancien = cookie; r = await api('POST', '/api/admin/mon-compte/sessions', {}); verif(r.s === 200, 'fermer les autres sessions');
  const c2 = cookie; cookie = ancien; r = await api('GET', '/api/admin/moi'); verif(r.s === 401, 'ancienne session révoquée', r.s); cookie = c2;
  r = await api('GET', '/api/admin/moi'); verif(r.s === 200, 'nouvelle session valide', r.s);
  r = await api('POST', '/api/admin/deconnexion'); cookie = ''; r = await api('GET', '/api/admin/moi'); verif(r.s === 401, 'déconnexion', r.s);

  // Le contenu de test est supprimé ; les lignes du journal restent (ajout seul), dans la base jetable.
  await requete('DELETE FROM dbo.evenements; DELETE FROM dbo.equipe; DELETE FROM dbo.actualites; DELETE FROM dbo.ressources; DELETE FROM dbo.visites');
} catch (e) { ko++; console.log('EXCEPTION', e.code ?? '', String(e.message).slice(0, 300), e.stack?.split('\n')[1]); }
finally { srv.close(); await fermer(); }
console.log(`\n${ok} vérifications réussies, ${ko} échec(s).`);
process.exit(ko ? 1 : 0);
