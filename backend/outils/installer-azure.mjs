// Installe le schéma et le compte « cygnos_api » dans une base Azure SQL, puis écrit .env pour les outils locaux.
// Les secrets sont saisis ici (masqués) ou générés : ils ne passent ni par la ligne de commande ni par l'écran.
import { readFileSync } from 'node:fs';
import { join } from 'node:path';
import { randomInt } from 'node:crypto';
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { Writable } from 'node:stream';
import sql from 'mssql';
import { ecrireEnv, lireEnv, RACINE } from './env.mjs';

const question = async (texte, masque = false) => {
  const sortie = new Writable({ write(c, _e, cb) { if (!masque) stdout.write(c); cb(); } });
  const rl = createInterface({ input: stdin, output: sortie, terminal: true });
  stdout.write(texte); const r = await rl.question(''); rl.close(); if (masque) stdout.write('\n'); return r.trim();
};
if (!stdin.isTTY) { console.error('Lancez cette commande dans un terminal interactif.'); process.exit(1); }

const env = lireEnv();
const serveur = (await question('Serveur Azure SQL (ex. cygnos.database.windows.net) : ')).replace(/^tcp:/, '').replace(/,1433$/, '');
if (!/^[a-z0-9-]+\.database\.windows\.net$/i.test(serveur)) { console.error('Adresse inattendue : elle doit finir par .database.windows.net'); process.exit(1); }
const base = (await question('Nom de la base [cygnos_bastion] : ')) || 'cygnos_bastion';
const admin = await question('Identifiant administrateur Azure SQL : ');
const mdpAdmin = await question('Mot de passe administrateur (masqué) : ', true);

let mdp = env.get('SQL_MOT_DE_PASSE') ?? '';
if (!mdp) { const a = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_.~'; mdp = 'Cy' + Array.from({ length: 34 }, () => a[randomInt(a.length)]).join('') + '9a'; }

const pool = await new sql.ConnectionPool({ server: serveur, port: 1433, database: base, user: admin, password: mdpAdmin, options: { encrypt: true, trustServerCertificate: false }, requestTimeout: 60000 }).connect()
  .catch(e => { console.error(`Connexion impossible (${e.code ?? e.message}). Vérifiez le pare-feu Azure (votre adresse IP doit être autorisée), l'identifiant et le nom de la base.`); process.exit(1); });
for (const f of ['azure/01-schema.sql', 'azure/02-securite.sql']) {
  console.log(`> ${f}`);
  const lots = readFileSync(join(RACINE, 'sql', f), 'utf8').replaceAll('$(CYGNOS_API_MDP)', mdp.replaceAll("'", "''")).split(/^\s*GO\s*$/im).map(x => x.trim()).filter(Boolean);
  for (const lot of lots) { try { await pool.request().batch(lot); } catch (e) { console.error(`Échec : ${String(e.message).replaceAll(mdp, '***').slice(0, 300)}`); await pool.close(); process.exit(1); } }
}
await pool.close();
ecrireEnv({ SQL_SERVEUR: serveur, SQL_PORT: '1433', SQL_BASE: base, SQL_UTILISATEUR: 'cygnos_api', SQL_MOT_DE_PASSE: mdp, SQL_FAIRE_CONFIANCE_CERTIFICAT: 'non' });
console.log('\nAzure SQL prêt. .env mis à jour (compte cygnos_api, mot de passe généré, non affiché).\nÉtape suivante : npm run preparer, npm run creer-admin, puis npm run variables-railway.');
