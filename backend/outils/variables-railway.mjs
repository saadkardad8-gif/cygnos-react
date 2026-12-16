// Copie dans le presse-papiers les variables à coller dans Railway (« Raw Editor »). Rien n'est affiché à l'écran.
import { spawnSync } from 'node:child_process';
import { lireEnv } from './env.mjs';

const e = lireEnv();
const requis = ['SQL_SERVEUR', 'SQL_BASE', 'SQL_UTILISATEUR', 'SQL_MOT_DE_PASSE', 'DATA_KEY', 'SESSION_SECRET'];
const manque = requis.filter(k => !e.get(k));
if (manque.length) { console.error(`Il manque dans .env : ${manque.join(', ')}. Lancez d'abord installer-azure et preparer.`); process.exit(1); }
const lignes = [...requis.map(k => `${k}=${e.get(k)}`), 'SQL_PORT=1433', 'SQL_FAIRE_CONFIANCE_CERTIFICAT=non', 'HOTE=0.0.0.0', 'NODE_ENV=production', 'COOKIE_SECURISE=oui',
  'PROXYS_DE_CONFIANCE=2', 'ORIGINES_AUTORISEES=', 'ADMIN_2FA_OBLIGATOIRE=1'];
const r = spawnSync(process.platform === 'win32' ? 'clip' : 'pbcopy', { input: lignes.join('\n'), shell: process.platform === 'win32' });
if (r.status !== 0) { console.error('Presse-papiers indisponible.'); process.exit(1); }
console.log(`Variables copiées dans le presse-papiers (${lignes.length} lignes, secrets inclus : ne les collez que dans Railway, puis videz le presse-papiers).`);
