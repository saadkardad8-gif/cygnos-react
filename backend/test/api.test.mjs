import { test, before, after } from 'node:test';
import assert from 'node:assert/strict';
import { createServer } from 'node:http';
import { randomBytes } from 'node:crypto';

process.env.DATA_KEY = randomBytes(32).toString('hex');
process.env.SESSION_SECRET = randomBytes(32).toString('hex');
const { creerApp } = await import('../src/app.mjs');
const { creerEmpreinteMotDePasse } = await import('../src/securite.mjs');
const { codePourPas, pasCourant } = await import('../src/lib/totp.mjs');

// Faux dépôt en mémoire : teste toute la logique de sécurité de l'API sans SQL Server.
function fauxDepot() {
  const d = { comptes: new Map(), echecs: [], limites: new Map(), journal: [], messages: [], candidatures: [], secours: new Map(), joueurs: new Map() };
  const m = {
    ping: async () => true, aujourdhuiMaroc: () => '2026-12-16',
    ajouterAudit: async (acteur, action, cible) => { d.journal.push({ acteur, action, cible }); },
    compterLimite: async (cle, max) => { const n = (d.limites.get(cle) ?? 0) + 1; d.limites.set(cle, n); return { ok: n <= max, secondes: 60 }; },
    effacerLimite: async cle => d.limites.delete(cle),
    noterEchecConnexion: async cle => d.echecs.push(cle),
    compterEchecsConnexion: async cle => d.echecs.filter(c => c === cle).length,
    effacerEchecsConnexion: async cle => { d.echecs = d.echecs.filter(c => c !== cle); },
    compterComptesAdmin: async () => d.comptes.size,
    lireCompteParIdentifiant: async v => [...d.comptes.values()].find(c => c.email === v || c.identifiant === v),
    lireCompteParId: async id => d.comptes.get(id),
    lireSessionCompte: async id => { const c = d.comptes.get(id); return c && { roleAcces: c.roleAcces, versionSession: c.versionSession, identifiant: c.identifiant, totpActif: c.totpActif }; },
    compterCodesSecours: async () => 0, resumeConnexions: async () => ({ dernieres: [], echecs7j: 0 }),
    listerActualites: async () => [], listerEvenements: async () => [{ id: 'e1', titre: 'Atelier' }], listerEquipe: async () => [], listerRessources: async () => [],
    ajouterMessage: async x => { d.messages.push(x); }, listerMessages: async () => d.messages, listerCandidatures: async () => [], purgerCandidaturesRefusees: async () => 0,
    ajouterCandidature: async c => { d.candidatures.push(c); return { etat: 'ok' }; },
    enregistrerChasse: async (p, nb) => { d.joueurs.set(p, nb); return nb; }, classementChasse: async () => [],
    invaliderSessions: async id => ++d.comptes.get(id).versionSession,
    lireSecretTotp: async () => null
  };
  return { d, m };
}
const cfg = { port: 0, hote: '127.0.0.1', production: true, origines: ['https://club.example'], proxys: 0, cookieSecurise: false, deuxFaObligatoire: false, sql: {} };
let serveur, base, F;
before(async () => {
  F = fauxDepot();
  const { sel, empreinte } = await creerEmpreinteMotDePasse('Un-mot-de-passe-solide-2026!');
  F.d.comptes.set('c1', { id: 'c1', identifiant: 'Test Admin', nom: 'Test Admin', fonction: 'Encadrant', email: 'admin@isga.ma', sel, empreinte, roleAcces: 'encadrant', versionSession: 0, totpActif: false });
  serveur = createServer(creerApp({ cfg, depot: F.m }));
  await new Promise(ok => serveur.listen(0, '127.0.0.1', ok));
  base = `http://127.0.0.1:${serveur.address().port}`;
});
after(() => serveur.close());
const appel = (chemin, o = {}) => fetch(base + chemin, { ...o, headers: { 'Content-Type': 'application/json', ...(o.headers ?? {}) }, body: o.json ? JSON.stringify(o.json) : o.body, redirect: 'manual' });
const connexion = async (extra = {}) => appel('/api/admin/connexion', { method: 'POST', json: { identifiant: 'admin@isga.ma', motDePasse: 'Un-mot-de-passe-solide-2026!', ...extra } });

test('santé et en-têtes de sécurité', async () => {
  const r = await appel('/api/sante', { headers: { 'X-Forwarded-Proto': 'https' } }); assert.equal(r.status, 200);
  assert.equal(r.headers.get('x-content-type-options'), 'nosniff'); assert.equal(r.headers.get('cache-control'), 'no-store');
  assert.match(r.headers.get('content-security-policy'), /default-src 'none'/); assert.ok(r.headers.get('strict-transport-security'));
});
test('404 hors API, 405 mauvaise méthode', async () => {
  assert.equal((await appel('/autre')).status, 404); assert.equal((await appel('/api/inconnu')).status, 404); assert.equal((await appel('/api/vitrine', { method: 'DELETE' })).status, 405);
});
test('CORS : seulement les origines autorisées, jamais pour l\'admin', async () => {
  const ok = await appel('/api/vitrine', { headers: { Origin: 'https://club.example' } }); assert.equal(ok.headers.get('access-control-allow-origin'), 'https://club.example');
  const ko = await appel('/api/vitrine', { headers: { Origin: 'https://evil.example' } }); assert.equal(ko.headers.get('access-control-allow-origin'), null);
  const adm = await appel('/api/admin/moi', { headers: { Origin: 'https://club.example' } }); assert.equal(adm.headers.get('access-control-allow-origin'), null); assert.equal(adm.status, 401);
  const pre = await appel('/api/contact', { method: 'OPTIONS', headers: { Origin: 'https://club.example' } }); assert.equal(pre.status, 204);
});
test('contact : validation, piège anti-robot, origine étrangère refusée', async () => {
  const bon = { nom: 'Alice', email: 'a@b.co', sujet: 'Bonjour', message: 'Un message assez long pour passer.', consent: true };
  assert.equal((await appel('/api/contact', { method: 'POST', json: { ...bon, message: 'court' } })).status, 400);
  assert.equal((await appel('/api/contact', { method: 'POST', json: { ...bon, consent: false } })).status, 400);
  assert.equal((await appel('/api/contact', { method: 'POST', json: { ...bon, site: 'robot' } })).status, 201); assert.equal(F.d.messages.length, 0);
  assert.equal((await appel('/api/contact', { method: 'POST', json: bon, headers: { Origin: 'https://evil.example' } })).status, 403);
  assert.equal((await appel('/api/contact', { method: 'POST', json: bon })).status, 201); assert.equal(F.d.messages.length, 1);
  assert.equal((await appel('/api/contact', { method: 'POST', body: 'x=1', headers: { 'Content-Type': 'text/plain' } })).status, 415);
});
test('corps trop gros refusé', async () => {
  const r = await appel('/api/contact', { method: 'POST', body: JSON.stringify({ a: 'x'.repeat(70_000) }) }); assert.equal(r.status, 413);
});
test('connexion : mauvais mot de passe, puis succès, cookie sécurisé', async () => {
  const mauvais = await connexion({ motDePasse: 'incorrect-incorrect' }); assert.equal(mauvais.status, 401);
  assert.equal((await mauvais.json()).erreur, 'E-mail ou mot de passe incorrect.');
  const inconnu = await connexion({ identifiant: 'nobody@x.y' }); assert.equal(inconnu.status, 401);   // même message : pas d'énumération
  const ok = await connexion(); assert.equal(ok.status, 200);
  const cookie = ok.headers.get('set-cookie'); assert.match(cookie, /HttpOnly/); assert.match(cookie, /SameSite=Strict/);
  const moi = await appel('/api/admin/moi', { headers: { Cookie: cookie.split(';')[0] } }); assert.equal(moi.status, 200);
  assert.equal((await moi.json()).moi.roleAcces, 'encadrant');
  assert.ok(F.d.journal.some(l => l.action === 'connexion_reussie') && F.d.journal.some(l => l.action === 'connexion_echec'));
});
test('session falsifiée ou révoquée refusée', async () => {
  const cookie = (await connexion()).headers.get('set-cookie').split(';')[0];
  const [nom, jeton] = [cookie.split('=')[0], cookie.slice(cookie.indexOf('=') + 1)];
  const falsifie = `${nom}=${jeton.slice(0, -3)}AAA`; assert.equal((await appel('/api/admin/moi', { headers: { Cookie: falsifie } })).status, 401);
  assert.equal((await appel('/api/admin/moi', { headers: { Cookie: cookie } })).status, 200);
  F.d.comptes.get('c1').versionSession++;                                                                 // « déconnecter tous les appareils »
  assert.equal((await appel('/api/admin/moi', { headers: { Cookie: cookie } })).status, 401);
  F.d.comptes.get('c1').versionSession--;
});
test('droits : un rôle sans permission est refusé', async () => {
  F.d.comptes.get('c1').roleAcces = 'membre';
  const cookie = (await connexion()).headers.get('set-cookie').split(';')[0];
  const r = await appel('/api/admin/candidatures', { headers: { Cookie: cookie } }); assert.equal(r.status, 403);
  F.d.comptes.get('c1').roleAcces = 'encadrant';
  assert.equal((await appel('/api/admin/candidatures', { headers: { Cookie: cookie } })).status, 200);
});
test('CSRF : une écriture admin depuis un autre site est refusée', async () => {
  const cookie = (await connexion()).headers.get('set-cookie').split(';')[0];
  const r = await appel('/api/admin/messages/00000000-0000-0000-0000-000000000000', { method: 'DELETE', headers: { Cookie: cookie, Origin: 'https://evil.example' } }); assert.equal(r.status, 403);
  const s = await appel('/api/admin/mon-compte/sessions', { method: 'POST', headers: { Cookie: cookie, 'Sec-Fetch-Site': 'cross-site' } }); assert.equal(s.status, 403);
});
test('blocage après des échecs répétés', async () => {
  for (let i = 0; i < 6; i++) await connexion({ identifiant: 'victime@isga.ma', motDePasse: 'mauvais-mauvais-1' });
  const r = await connexion({ identifiant: 'victime@isga.ma', motDePasse: 'mauvais-mauvais-1' }); assert.equal(r.status, 429);
});
test('2FA : code requis puis accepté', async () => {
  F.d.limites.clear(); F.d.echecs.length = 0;
  const { genererSecretTotp } = await import('../src/lib/totp.mjs');
  const secret = genererSecretTotp(); const c = F.d.comptes.get('c1'); c.totpActif = true; let dernier = 0;
  F.m.lireSecretTotp = async () => ({ secret, actif: true, pas: dernier }); F.m.noterPasTotp = async (_i, pas) => { if (pas > dernier) { dernier = pas; return true; } return false; };
  const etape1 = await connexion(); assert.equal(etape1.status, 200); assert.equal((await etape1.json()).code_requis, true); assert.equal(etape1.headers.get('set-cookie'), null);
  const mauvais = await connexion({ code: '000000' }); assert.equal(mauvais.status, 401);
  const bon = await connexion({ code: codePourPas(secret, pasCourant()) }); assert.equal(bon.status, 200); assert.ok(bon.headers.get('set-cookie'));
  const rejeu = await connexion({ code: codePourPas(secret, pasCourant()) }); assert.equal(rejeu.status, 401);      // un code ne sert qu'une fois
  c.totpActif = false;
});
test('chasse au flag : seuls les vrais drapeaux comptent', async () => {
  F.d.limites.clear();
  const r = await appel('/api/chasse/score', { method: 'POST', json: { pseudo: 'loup_42', drapeaux: ['CYGNOS{faux}', 'CYGNOS{console_ouverte}', 'CYGNOS{console_ouverte}'] } });
  assert.equal(r.status, 200); assert.equal((await r.json()).nb, 1);
  assert.equal((await appel('/api/chasse/score', { method: 'POST', json: { pseudo: 'x', drapeaux: [] } })).status, 400);
  assert.equal((await appel('/api/chasse/score', { method: 'POST', json: { pseudo: '<script>', drapeaux: ['CYGNOS{console_ouverte}'] } })).status, 400);
  assert.equal((await appel('/api/chasse/score', { method: 'POST', json: { pseudo: 'loup_43', drapeaux: ['CYGNOS{faux}'] } })).status, 400);
});
