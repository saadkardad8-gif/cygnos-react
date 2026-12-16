// Accès aux données (SQL Server). Chaque fonction = une opération métier ; les valeurs passent toujours par des paramètres.
import { randomUUID } from 'node:crypto';
import { requete, transaction, T } from './bd.mjs';
import { chiffrer, dechiffrer, empreinteCle, indexEmail, signerJournal } from './lib/chiffrement.mjs';

const iso = d => (d instanceof Date ? d.toISOString() : String(d));
const maintenantS = () => Math.floor(Date.now() / 1000);

/* ================= Journal de sécurité ================= */
const champsSignes = (l, prec) => [prec, l.seq, l.cree_le, l.acteur, l.action, l.cible, l.ip_cle];

/** Ajoute une ligne signée et chaînée. Jamais de donnée personnelle : des identifiants et une empreinte de l'IP. */
export async function ajouterAudit(acteur, action, cible = '', ip = '') {
  for (let essai = 0; essai < 4; essai++) {
    try {
      await transaction(async tx => {
        const { lignes } = await requete('SELECT TOP 1 seq, signature FROM dbo.journal_audit WITH (UPDLOCK, HOLDLOCK) ORDER BY seq DESC', {}, tx);
        const derniere = lignes[0];
        const ligne = { seq: (derniere?.seq ?? 0) + 1, cree_le: new Date().toISOString(), acteur: String(acteur).slice(0, 80), action: String(action).slice(0, 80), cible: String(cible).slice(0, 200), ip_cle: ip ? empreinteCle('ip', ip) : '' };
        const prec = derniere?.signature ?? 'origine';
        await requete(`INSERT INTO dbo.journal_audit (seq, cree_le, acteur, action, cible, ip_cle, signature_prec, signature)
          VALUES (@seq, @cree, @acteur, @action, @cible, @ip, @prec, @sig)`,
        { seq: ligne.seq, cree: ligne.cree_le, acteur: ligne.acteur, action: ligne.action, cible: ligne.cible, ip: ligne.ip_cle, prec, sig: signerJournal(champsSignes(ligne, prec)) }, tx);
      });
      return;
    } catch (e) {
      if ((e.number === 2627 || e.number === 1205) && essai < 3) continue;   // deux écritures simultanées : on recommence
      throw e;
    }
  }
}
export async function verifierJournal() {
  const { lignes } = await requete('SELECT seq, cree_le, acteur, action, cible, ip_cle, signature_prec, signature FROM dbo.journal_audit ORDER BY seq');
  let prec = 'origine', attendu = 1, total = 0;
  for (const l of lignes) {
    const ligne = { ...l, cible: l.cible ?? '', ip_cle: (l.ip_cle ?? '').trim() };
    if (l.seq !== attendu || l.signature_prec.trim() !== prec || l.signature.trim() !== signerJournal(champsSignes(ligne, prec))) return { ok: false, total, erreurAu: l.seq };
    prec = l.signature.trim(); attendu++; total++;
  }
  return { ok: true, total };
}
export const derniersEvenementsAudit = async (n = 25) =>
  (await requete('SELECT TOP (@n) seq, cree_le AS creeLe, acteur, action, cible FROM dbo.journal_audit ORDER BY seq DESC', { n })).lignes;
export const toutLeJournal = async () =>
  (await requete('SELECT seq, cree_le AS creeLe, acteur, action, cible, ip_cle AS ipCle, signature_prec AS signaturePrec, signature FROM dbo.journal_audit ORDER BY seq')).lignes;
export async function resumeConnexions(compteId, n = 5) {
  const dernieres = (await requete("SELECT TOP (@n) cree_le AS creeLe FROM dbo.journal_audit WHERE acteur = @id AND action = N'connexion_reussie' ORDER BY seq DESC", { n, id: compteId })).lignes.map(l => l.creeLe);
  const depuis = new Date(Date.now() - 7 * 86400 * 1000).toISOString();
  const { lignes } = await requete("SELECT COUNT(*) AS n FROM dbo.journal_audit WHERE cible = @id AND action IN (N'connexion_echec', N'connexion_2fa_echec') AND cree_le > @depuis", { id: compteId, depuis });
  return { dernieres, echecs7j: lignes[0].n };
}

/* ================= Blocage et limites de débit ================= */
export async function noterEchecConnexion(cle) {
  await requete('INSERT INTO dbo.echecs_connexion (cle, quand) VALUES (@cle, @q); DELETE FROM dbo.echecs_connexion WHERE quand < @vieux',
    { cle, q: [T.BigInt, maintenantS()], vieux: [T.BigInt, maintenantS() - 86400] });
}
export const compterEchecsConnexion = async (cle, fenetreS) =>
  (await requete('SELECT COUNT(*) AS n FROM dbo.echecs_connexion WHERE cle = @cle AND quand > @depuis', { cle, depuis: [T.BigInt, maintenantS() - fenetreS] })).lignes[0].n;
export const effacerEchecsConnexion = cle => requete('DELETE FROM dbo.echecs_connexion WHERE cle = @cle', { cle });

/** Compte une tentative dans la fenêtre donnée ; `ok` devient faux quand le maximum est dépassé. */
export async function compterLimite(cle, max, fenetreMs) {
  const h = empreinteCle('limite', cle); const maintenant = Date.now();
  return transaction(async tx => {
    const { lignes } = await requete('SELECT n, debut FROM dbo.limites WITH (UPDLOCK, HOLDLOCK) WHERE cle = @cle', { cle: h }, tx);
    const l = lignes[0];
    if (!l || maintenant - Number(l.debut) > fenetreMs) {
      if (l) await requete('UPDATE dbo.limites SET n = 1, debut = @d WHERE cle = @cle', { cle: h, d: [T.BigInt, maintenant] }, tx);
      else await requete('INSERT INTO dbo.limites (cle, n, debut) VALUES (@cle, 1, @d)', { cle: h, d: [T.BigInt, maintenant] }, tx);
      if (Math.random() < 0.05) await requete('DELETE FROM dbo.limites WHERE debut < @v', { v: [T.BigInt, maintenant - 86400000] }, tx);
      return { ok: true, secondes: 0 };
    }
    await requete('UPDATE dbo.limites SET n = n + 1 WHERE cle = @cle', { cle: h }, tx);
    return { ok: l.n + 1 <= max, secondes: Math.ceil((Number(l.debut) + fenetreMs - maintenant) / 1000) };
  });
}
export const effacerLimite = cle => requete('DELETE FROM dbo.limites WHERE cle = @cle', { cle: empreinteCle('limite', cle) });

/* ================= Comptes d'administration ================= */
const SELECT_COMPTE = `SELECT id, identifiant, nom, fonction, email, sel, empreinte, role_acces AS roleAcces, version_session AS versionSession,
  totp_actif AS totpActif, cree_le AS creeLe FROM dbo.comptes_admin`;
const versCompte = l => l && { ...l, sel: l.sel.trim(), empreinte: l.empreinte.trim(), totpActif: !!l.totpActif, role: l.fonction };
export const compterComptesAdmin = async () => (await requete('SELECT COUNT(*) AS n FROM dbo.comptes_admin')).lignes[0].n;
export const lireCompteParIdentifiant = async v =>
  versCompte((await requete(`${SELECT_COMPTE} WHERE email = @v OR identifiant = @v`, { v })).lignes[0]);
export const lireCompteParId = async id => versCompte((await requete(`${SELECT_COMPTE} WHERE id = @id`, { id })).lignes[0]);
export const lireSessionCompte = async id => {
  const l = (await requete('SELECT role_acces AS roleAcces, version_session AS versionSession, identifiant, totp_actif AS totpActif FROM dbo.comptes_admin WHERE id = @id', { id })).lignes[0];
  return l && { ...l, totpActif: !!l.totpActif };
};
export async function creerCompteAdmin({ identifiant, nom, fonction = '', email, sel, empreinte, roleAcces }) {
  const id = randomUUID();
  await requete('INSERT INTO dbo.comptes_admin (id, identifiant, nom, fonction, email, sel, empreinte, role_acces) VALUES (@id, @identifiant, @nom, @fonction, @email, @sel, @empreinte, @role)',
    { id, identifiant, nom, fonction, email, sel, empreinte, role: roleAcces });
  return id;
}
export async function definirMotDePasse(id, sel, empreinte) {
  const { lignes } = await requete('UPDATE dbo.comptes_admin SET sel = @sel, empreinte = @e, version_session = version_session + 1 OUTPUT inserted.version_session AS v WHERE id = @id', { id, sel, e: empreinte });
  return lignes[0].v;
}
export async function invaliderSessions(id) {
  const { lignes } = await requete('UPDATE dbo.comptes_admin SET version_session = version_session + 1 OUTPUT inserted.version_session AS v WHERE id = @id', { id });
  return lignes[0]?.v ?? 0;
}

/* --- Double authentification (TOTP) --- */
export const preparerTotp = async (id, secret) =>
  (await requete('UPDATE dbo.comptes_admin SET totp_secret = @s, totp_actif = 0, totp_pas = 0 WHERE id = @id', { id, s: chiffrer(secret, `comptes_admin.totp.${id}`) })).touchees > 0;
export async function lireSecretTotp(id) {
  const l = (await requete('SELECT totp_secret AS s, totp_actif AS a, totp_pas AS p FROM dbo.comptes_admin WHERE id = @id', { id })).lignes[0];
  if (!l || !l.s) return null;
  return { secret: dechiffrer(l.s, `comptes_admin.totp.${id}`), actif: !!l.a, pas: Number(l.p) };
}
/** Un code TOTP ne sert qu'une fois : le pas n'est accepté que s'il est postérieur au dernier (mise à jour atomique). */
export const noterPasTotp = async (id, pas) =>
  (await requete('UPDATE dbo.comptes_admin SET totp_pas = @pas WHERE id = @id AND totp_pas < @pas', { id, pas: [T.BigInt, pas] })).touchees > 0;
export const activerTotp = (id, pas, empreintes) => transaction(async tx => {
  await requete('UPDATE dbo.comptes_admin SET totp_actif = 1, totp_pas = @pas WHERE id = @id', { id, pas: [T.BigInt, pas] }, tx);
  await requete('DELETE FROM dbo.codes_secours WHERE compte_id = @id', { id }, tx);
  for (const e of empreintes) await requete('INSERT INTO dbo.codes_secours (compte_id, empreinte) VALUES (@id, @e)', { id, e }, tx);
});
export const desactiverTotp = id => transaction(async tx => {
  await requete("UPDATE dbo.comptes_admin SET totp_actif = 0, totp_secret = N'', totp_pas = 0 WHERE id = @id", { id }, tx);
  await requete('DELETE FROM dbo.codes_secours WHERE compte_id = @id', { id }, tx);
});
export const consommerCodeSecours = async (id, empreinte) =>
  (await requete('DELETE FROM dbo.codes_secours WHERE compte_id = @id AND empreinte = @e', { id, e: empreinte })).touchees > 0;
export const compterCodesSecours = async id => (await requete('SELECT COUNT(*) AS n FROM dbo.codes_secours WHERE compte_id = @id', { id })).lignes[0].n;

/* ================= Contenu du club ================= */
export const listerEquipe = async () =>
  (await requete('SELECT id, nom, role, email, presentation, prenom FROM dbo.equipe ORDER BY ordre ASC, nom ASC')).lignes;
export async function creerMembre(m) {
  const id = randomUUID();
  await requete(`INSERT INTO dbo.equipe (id, nom, role, ordre, email, presentation, prenom)
    VALUES (@id, @nom, @role, (SELECT COALESCE(MAX(ordre), -1) + 1 FROM dbo.equipe), @email, @pres, @prenom)`,
  { id, nom: m.nom, role: m.role, email: m.email ?? '', pres: m.presentation ?? '', prenom: m.prenom ?? '' });
  return id;
}
export const modifierMembre = async (id, m) =>
  (await requete('UPDATE dbo.equipe SET nom=@nom, role=@role, email=@email, presentation=@pres, prenom=@prenom WHERE id=@id',
    { id, nom: m.nom, role: m.role, email: m.email ?? '', pres: m.presentation ?? '', prenom: m.prenom ?? '' })).touchees > 0;
export const supprimerMembre = async id => (await requete('DELETE FROM dbo.equipe WHERE id = @id', { id })).touchees > 0;

export const listerEvenements = async () =>
  (await requete(`SELECT id, titre, type, date, lieu, description, places, 0 AS inscrits, 0 AS attente FROM dbo.evenements
    ORDER BY CASE WHEN date = '' THEN 1 ELSE 0 END, date ASC, titre ASC`)).lignes;
export async function creerEvenement(e) {
  const id = randomUUID();
  await requete('INSERT INTO dbo.evenements (id, titre, type, date, lieu, description, places) VALUES (@id, @titre, @type, @date, @lieu, @d, @places)',
    { id, titre: e.titre, type: e.type, date: e.date, lieu: e.lieu, d: e.description, places: e.places });
  return id;
}
export const modifierEvenement = async (id, e) =>
  (await requete('UPDATE dbo.evenements SET titre=@titre, type=@type, date=@date, lieu=@lieu, description=@d, places=@places WHERE id=@id',
    { id, titre: e.titre, type: e.type, date: e.date, lieu: e.lieu, d: e.description, places: e.places })).touchees > 0;
export const supprimerEvenement = async id => (await requete('DELETE FROM dbo.evenements WHERE id = @id', { id })).touchees > 0;

const versActu = l => ({ ...l, publie: !!l.publie, creeLe: iso(l.creeLe) });
export const listerActualites = async (seulementPubliees = false, limite = 100) =>
  (await requete(`SELECT TOP (@limite) id, titre, contenu, publie, cree_le AS creeLe, auteur FROM dbo.actualites ${seulementPubliees ? 'WHERE publie = 1' : ''} ORDER BY cree_le DESC`, { limite })).lignes.map(versActu);
export async function creerActualite(a, auteur) {
  const id = randomUUID();
  await requete('INSERT INTO dbo.actualites (id, titre, contenu, publie, auteur) VALUES (@id, @titre, @contenu, @publie, @auteur)', { id, titre: a.titre, contenu: a.contenu, publie: !!a.publie, auteur });
  return id;
}
export const modifierActualite = async (id, a) =>
  (await requete('UPDATE dbo.actualites SET titre=@titre, contenu=@contenu, publie=@publie WHERE id=@id', { id, titre: a.titre, contenu: a.contenu, publie: !!a.publie })).touchees > 0;
export const supprimerActualite = async id => (await requete('DELETE FROM dbo.actualites WHERE id = @id', { id })).touchees > 0;

export const listerRessources = async () =>
  (await requete('SELECT id, titre, url, categorie, type, niveau, description FROM dbo.ressources ORDER BY categorie, titre')).lignes;
export async function creerRessource(r) {
  const id = randomUUID();
  await requete('INSERT INTO dbo.ressources (id, titre, url, categorie, type, niveau, description) VALUES (@id, @titre, @url, @cat, @type, @niveau, @d)',
    { id, titre: r.titre, url: r.url, cat: r.categorie, type: r.type, niveau: r.niveau, d: r.description });
  return id;
}
export const modifierRessource = async (id, r) =>
  (await requete('UPDATE dbo.ressources SET titre=@titre, url=@url, categorie=@cat, type=@type, niveau=@niveau, description=@d WHERE id=@id',
    { id, titre: r.titre, url: r.url, cat: r.categorie, type: r.type, niveau: r.niveau, d: r.description })).touchees > 0;
export const supprimerRessource = async id => (await requete('DELETE FROM dbo.ressources WHERE id = @id', { id })).touchees > 0;

/* ================= Candidatures (nom, e-mail, téléphone, motivation chiffrés) ================= */
export async function ajouterCandidature(c) {
  const id = randomUUID();
  try {
    await transaction(async tx => {
      await requete(`INSERT INTO dbo.candidatures (id, nom, email, telephone, email_idx, campus, filiere, annee, niveau, motivation, consentement_le)
        VALUES (@id, @nom, @email, @tel, @idx, @campus, @filiere, @annee, @niveau, @motiv, SYSUTCDATETIME())`,
      { id, nom: chiffrer(c.nom, `candidatures.nom.${id}`), email: chiffrer(c.email, `candidatures.email.${id}`), tel: chiffrer(c.telephone, `candidatures.telephone.${id}`),
        idx: indexEmail(c.email), campus: c.campus, filiere: c.filiere, annee: c.annee, niveau: c.niveau, motiv: chiffrer(c.motivation, `candidatures.motivation.${id}`) }, tx);
      for (const d of new Set(c.domaines)) await requete('INSERT INTO dbo.candidature_domaines (candidature_id, domaine_id) VALUES (@id, @d)', { id, d }, tx);
    });
    return { etat: 'ok', id };
  } catch (e) {
    if (e.number === 2627 || e.number === 2601) return { etat: 'doublon' };
    throw e;
  }
}
export async function listerCandidatures() {
  const { lignes } = await requete('SELECT id, cree_le, statut, nom, email, telephone, campus, filiere, annee, niveau, motivation FROM dbo.candidatures ORDER BY cree_le DESC');
  const domaines = new Map();
  for (const l of (await requete('SELECT candidature_id AS c, domaine_id AS d FROM dbo.candidature_domaines ORDER BY domaine_id')).lignes) (domaines.get(l.c) ?? domaines.set(l.c, []).get(l.c)).push(l.d);
  return lignes.map(l => ({
    id: l.id, creeLe: iso(l.cree_le), statut: l.statut, campus: l.campus, filiere: l.filiere, annee: l.annee, niveau: l.niveau, reponses: [],
    nom: dechiffrer(l.nom, `candidatures.nom.${l.id}`), email: dechiffrer(l.email, `candidatures.email.${l.id}`),
    telephone: dechiffrer(l.telephone, `candidatures.telephone.${l.id}`), motivation: dechiffrer(l.motivation, `candidatures.motivation.${l.id}`),
    domaines: domaines.get(l.id) ?? []
  }));
}
export const changerStatut = async (id, statut) =>
  (await requete('UPDATE dbo.candidatures SET statut = @statut, statut_le = SYSUTCDATETIME() WHERE id = @id', { id, statut })).touchees > 0;
export const supprimerCandidature = async id => (await requete('DELETE FROM dbo.candidatures WHERE id = @id', { id })).touchees > 0;
export const supprimerToutesCandidatures = async () => (await requete('DELETE FROM dbo.candidatures')).touchees;
/** Les candidatures refusées sont effacées au bout de 6 mois (on ne garde pas de données personnelles inutilement). */
export const purgerCandidaturesRefusees = async (mois = 6) =>
  (await requete("DELETE FROM dbo.candidatures WHERE statut = 'refusee' AND statut_le < DATEADD(MONTH, -@m, SYSUTCDATETIME())", { m: mois })).touchees;

/* ================= Messages de contact (chiffrés) ================= */
export async function ajouterMessage(m) {
  const id = randomUUID();
  await requete('INSERT INTO dbo.messages_contact (id, nom, email, sujet, message) VALUES (@id, @nom, @email, @sujet, @message)',
    { id, nom: chiffrer(m.nom, `messages_contact.nom.${id}`), email: chiffrer(m.email, `messages_contact.email.${id}`), sujet: chiffrer(m.sujet, `messages_contact.sujet.${id}`), message: chiffrer(m.message, `messages_contact.message.${id}`) });
  return id;
}
export const listerMessages = async () =>
  (await requete('SELECT TOP 500 id, cree_le, nom, email, sujet, message, lu FROM dbo.messages_contact ORDER BY cree_le DESC')).lignes.map(l => ({
    id: l.id, creeLe: iso(l.cree_le), lu: !!l.lu,
    nom: dechiffrer(l.nom, `messages_contact.nom.${l.id}`), email: dechiffrer(l.email, `messages_contact.email.${l.id}`),
    sujet: dechiffrer(l.sujet, `messages_contact.sujet.${l.id}`), message: dechiffrer(l.message, `messages_contact.message.${l.id}`)
  }));
export const marquerMessage = async (id, lu) => (await requete('UPDATE dbo.messages_contact SET lu = @lu WHERE id = @id', { id, lu })).touchees > 0;
export const supprimerMessage = async id => (await requete('DELETE FROM dbo.messages_contact WHERE id = @id', { id })).touchees > 0;

/* ================= Chasse au flag : classement public ================= */
export const classementChasse = async (limite = 20) =>
  (await requete('SELECT TOP (@limite) pseudo, nb, maj_le AS majLe FROM dbo.chasse_joueurs ORDER BY nb DESC, maj_le ASC', { limite })).lignes.map(l => ({ ...l, majLe: iso(l.majLe) }));
export const listerChasse = async () =>
  (await requete('SELECT id, pseudo, nb, maj_le AS majLe FROM dbo.chasse_joueurs ORDER BY nb DESC, maj_le ASC')).lignes.map(l => ({ ...l, majLe: iso(l.majLe) }));
export async function enregistrerChasse(pseudo, nb) {
  const { lignes } = await requete(`SET XACT_ABORT ON; BEGIN TRAN;
    UPDATE dbo.chasse_joueurs WITH (UPDLOCK, HOLDLOCK) SET nb = CASE WHEN @nb > nb THEN @nb ELSE nb END, maj_le = CASE WHEN @nb > nb THEN SYSUTCDATETIME() ELSE maj_le END WHERE pseudo = @pseudo;
    IF @@ROWCOUNT = 0 INSERT INTO dbo.chasse_joueurs (id, pseudo, nb) VALUES (@id, @pseudo, @nb);
    COMMIT; SELECT nb FROM dbo.chasse_joueurs WHERE pseudo = @pseudo;`, { pseudo, nb, id: randomUUID() });
  return lignes[0]?.nb ?? nb;
}
export const supprimerJoueurChasse = async id => (await requete('DELETE FROM dbo.chasse_joueurs WHERE id = @id', { id })).touchees > 0;

/* ================= Visites et statistiques ================= */
export const compterVisite = jour => requete('MERGE dbo.visites WITH (HOLDLOCK) AS c USING (SELECT @j AS jour) AS s ON c.jour = s.jour WHEN MATCHED THEN UPDATE SET nb = nb + 1 WHEN NOT MATCHED THEN INSERT (jour, nb) VALUES (@j, 1);', { j: jour });
export const reinitialiserVisites = async () => (await requete('DELETE FROM dbo.visites')).touchees;
const jourMaroc = (d = new Date()) => new Intl.DateTimeFormat('en-CA', { timeZone: 'Africa/Casablanca', year: 'numeric', month: '2-digit', day: '2-digit' }).format(d);
export const aujourdhuiMaroc = jourMaroc;
export async function statistiquesParJour(jours = 14) {
  const base = new Date(`${jourMaroc()}T00:00:00Z`);
  const liste = []; for (let k = jours - 1; k >= 0; k--) liste.push(new Date(base.getTime() - k * 86_400_000).toISOString().slice(0, 10));
  const modele = () => new Map(liste.map(j => [j, 0]));
  const visites = modele();
  for (const l of (await requete('SELECT jour, nb FROM dbo.visites WHERE jour >= @j', { j: liste[0] })).lignes) if (visites.has(l.jour)) visites.set(l.jour, l.nb);
  const candidatures = modele();
  const depuis = new Date(base.getTime() - jours * 86_400_000);
  for (const l of (await requete('SELECT cree_le FROM dbo.candidatures WHERE cree_le >= @d', { d: depuis })).lignes) { const j = jourMaroc(l.cree_le); if (candidatures.has(j)) candidatures.set(j, candidatures.get(j) + 1); }
  const versListe = m => [...m].map(([jour, nb]) => ({ jour, nb }));
  return { visites: versListe(visites), inscriptions: versListe(modele()), candidatures: versListe(candidatures),
    totalVisites: (await requete('SELECT COALESCE(SUM(nb), 0) AS n FROM dbo.visites')).lignes[0].n };
}
export { ping } from './bd.mjs';
