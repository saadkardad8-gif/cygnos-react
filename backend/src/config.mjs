import { existsSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
// Charge .env (à côté de package.json) pour le serveur ET les outils ; les variables déjà définies gagnent.
const ENV = fileURLToPath(new URL('../.env', import.meta.url));
if (existsSync(ENV)) { try { process.loadEnvFile(ENV); } catch { /* .env illisible : problemes() le signalera */ } }
// Lecture et vérification de la configuration. L'API refuse de démarrer si une clé manque : pas de valeur par défaut dangereuse.
const lire = nom => (process.env[nom] ?? '').trim();
const oui = (nom, defaut) => { const v = lire(nom).toLowerCase(); return v === '' ? defaut : ['1', 'oui', 'true', 'yes'].includes(v); };

export function charger() {
  const c = {
    port: Number(lire('PORT') || 8090),
    hote: lire('HOTE') || '127.0.0.1',
    production: lire('NODE_ENV') !== 'development',
    sql: {
      serveur: lire('SQL_SERVEUR') || 'localhost',
      port: Number(lire('SQL_PORT') || 1433),
      base: lire('SQL_BASE') || 'cygnos_bastion',
      utilisateur: lire('SQL_UTILISATEUR') || 'cygnos_api',
      motDePasse: process.env.SQL_MOT_DE_PASSE ?? '',
      confianceCertificat: oui('SQL_FAIRE_CONFIANCE_CERTIFICAT', false)
    },
    origines: lire('ORIGINES_AUTORISEES').split(',').map(o => o.trim().replace(/\/+$/, '')).filter(Boolean),
    proxys: Math.max(0, Math.min(5, Number(lire('PROXYS_DE_CONFIANCE') || 0))),
    cookieSecurise: oui('COOKIE_SECURISE', true),
    deuxFaObligatoire: lire('ADMIN_2FA_OBLIGATOIRE') !== '0'
  };
  return c;
}

/** Problèmes bloquants de configuration (liste vide = tout va bien). */
export function problemes(c) {
  const p = [];
  if (!/^[0-9a-f]{64}$/i.test(process.env.DATA_KEY ?? '')) p.push('DATA_KEY absente ou invalide (64 caractères hexadécimaux). Lancez « npm run preparer ».');
  if ((process.env.SESSION_SECRET ?? '').length < 32) p.push('SESSION_SECRET absent ou trop court (32 caractères minimum). Lancez « npm run preparer ».');
  if (!c.sql.motDePasse) p.push('SQL_MOT_DE_PASSE est vide dans .env.');
  if (!Number.isInteger(c.port) || c.port < 1 || c.port > 65535) p.push('PORT invalide.');
  if (c.production && c.sql.confianceCertificat) console.warn('[avertissement] SQL_FAIRE_CONFIANCE_CERTIFICAT=oui : acceptable pour un SQL Server local, à éviter ailleurs (risque d’interception).');
  if (!c.cookieSecurise) console.warn('[avertissement] COOKIE_SECURISE=non : le cookie de session peut circuler sans HTTPS. Réservé aux tests locaux.');
  return p;
}
