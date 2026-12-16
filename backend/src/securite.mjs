// Mots de passe (scrypt), sessions signées, second facteur et contrôles d'accès.
import { createHmac, randomBytes, scrypt, timingSafeEqual } from 'node:crypto';
import { empreinteCle } from './lib/chiffrement.mjs';
import { normaliserCodeSecours, ressembleCodeSecours, verifierCodeTotp } from './lib/totp.mjs';
import { peut } from './lib/roles.mjs';

export const COOKIE_SESSION = 'cygnos_session';
const DUREE_SECONDES = 8 * 3600;
const DUREE_SOUVENIR = 14 * 24 * 3600;
const secret = () => process.env.SESSION_SECRET;

/* ---------- Mots de passe ---------- */
const deriveur = (mdp, sel) => new Promise((ok, ko) => scrypt(mdp, sel, 64, { N: 32768, r: 8, p: 1, maxmem: 64 * 1024 * 1024 }, (e, cle) => (e ? ko(e) : ok(cle))));
export async function creerEmpreinteMotDePasse(mdp) {
  const sel = randomBytes(16).toString('hex');
  return { sel, empreinte: (await deriveur(mdp, sel)).toString('hex') };
}
/** Renvoie le compte si le mot de passe est bon. Même durée de calcul si le compte n'existe pas (pas d'énumération des comptes). */
export async function verifierMotDePasse(compte, mdp) {
  if (!compte) { await deriveur(mdp || 'invalid-password', 'cygnos-constant-login-salt'); return false; }
  const calculee = await deriveur(mdp, compte.sel);
  const stockee = Buffer.from(compte.empreinte, 'hex');
  return calculee.length === stockee.length && timingSafeEqual(calculee, stockee);
}

/* ---------- Sessions : jeton signé (HMAC-SHA256), la version de session du compte permet de tout révoquer ---------- */
const signer = donnees => createHmac('sha256', secret()).update(donnees).digest('base64url');
export function creerJeton(compteId, version = 0, souvenir = false) {
  const charge = Buffer.from(JSON.stringify({ exp: Math.floor(Date.now() / 1000) + (souvenir ? DUREE_SOUVENIR : DUREE_SECONDES), n: randomBytes(16).toString('hex'), sub: compteId, v: version, ...(souvenir ? { r: 1 } : {}) })).toString('base64url');
  return `${charge}.${signer(charge)}`;
}
export async function lireSession(jeton, depot) {
  if (!jeton || !secret()) return null;
  const [charge, signature] = jeton.split('.');
  if (!charge || !signature) return null;
  const a = Buffer.from(signature), b = Buffer.from(signer(charge));
  if (a.length !== b.length || !timingSafeEqual(a, b)) return null;
  try {
    const d = JSON.parse(Buffer.from(charge, 'base64url').toString());
    if (typeof d.exp !== 'number' || d.exp <= Date.now() / 1000 || !d.sub) return null;
    const compte = await depot.lireSessionCompte(d.sub);       // le rôle vient de la base, jamais du jeton
    if (!compte || compte.versionSession !== (d.v ?? 0)) return null;
    return { compteId: d.sub, role: compte.roleAcces, identifiant: compte.identifiant, souvenir: d.r === 1, totpActif: compte.totpActif };
  } catch { return null; }
}
export const optionsCookie = (cfg, souvenir = false) =>
  `HttpOnly; SameSite=Strict; Path=/; Max-Age=${souvenir ? DUREE_SOUVENIR : DUREE_SECONDES}${cfg.cookieSecurise ? '; Secure' : ''}`;
export const cookieSession = (cfg, jeton, souvenir) => `${COOKIE_SESSION}=${jeton}; ${optionsCookie(cfg, souvenir)}`;
export const cookieEffacee = cfg => `${COOKIE_SESSION}=; HttpOnly; SameSite=Strict; Path=/; Max-Age=0${cfg.cookieSecurise ? '; Secure' : ''}`;

/* ---------- Second facteur ---------- */
export const empreinteCodeSecours = (compteId, code) => empreinteCle(`code-secours:${compteId}`, normaliserCodeSecours(code));
export async function verifierSecondFacteur(depot, compteId, saisi) {
  if (ressembleCodeSecours(saisi)) return depot.consommerCodeSecours(compteId, empreinteCodeSecours(compteId, saisi));
  const totp = await depot.lireSecretTotp(compteId);
  if (!totp?.actif) return false;
  const pas = verifierCodeTotp(totp.secret, saisi, totp.pas);
  return pas !== null && (await depot.noterPasTotp(compteId, pas));
}
export { peut };
