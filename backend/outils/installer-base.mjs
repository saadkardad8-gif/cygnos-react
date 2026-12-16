// Crée la base cygnos_bastion et le compte SQL « cygnos_api » (droits minimaux) avec sqlcmd, en authentification Windows.
//   node outils/installer-base.mjs [--serveur localhost\SQLEXPRESS]
import { randomInt } from 'node:crypto';
import { spawnSync } from 'node:child_process';
import { join } from 'node:path';
import { ecrireEnv, lireEnv, RACINE } from './env.mjs';

const i = process.argv.indexOf('--serveur');
const serveur = i > 0 ? process.argv[i + 1] : (lireEnv().get('SQL_SERVEUR_INSTALL') || 'localhost');
const env = lireEnv();

// Mot de passe du compte applicatif : généré ici, écrit dans .env, transmis à sqlcmd par l'environnement (jamais en argument de commande).
let mdp = env.get('SQL_MOT_DE_PASSE') ?? '';
if (!mdp) {
  const alphabet = 'ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnopqrstuvwxyz23456789-_.~';
  mdp = 'Cy' + Array.from({ length: 34 }, () => alphabet[randomInt(alphabet.length)]).join('') + '9a';
  ecrireEnv({ SQL_MOT_DE_PASSE: mdp });
  console.log('Mot de passe du compte cygnos_api généré et enregistré dans .env (non affiché).');
}
for (const f of ['01-base-et-schema.sql', '02-securite.sql']) {
  console.log(`> ${f} sur ${serveur}`);
  const r = spawnSync('sqlcmd', ['-S', serveur, '-E', '-C', '-b', '-i', join(RACINE, 'sql', f)], { env: { ...process.env, CYGNOS_API_MDP: mdp }, encoding: 'utf8' });
  if (r.error) { console.error('sqlcmd introuvable. Installez « sqlcmd » (outils en ligne de commande SQL Server) ou exécutez les fichiers du dossier sql/ avec SSMS.'); process.exit(1); }
  process.stdout.write((r.stdout ?? '').replaceAll(mdp, '***'));
  if (r.status !== 0) { process.stderr.write((r.stderr ?? '').replaceAll(mdp, '***')); console.error(`Échec de ${f} (code ${r.status}).`); process.exit(1); }
}
const local = /^(localhost|127\.0\.0\.1|\.)(\\|$)/i.test(serveur);
// Sur la même machine, le certificat auto-signé de SQL Server est accepté (le trafic ne quitte pas le PC) ; ailleurs il faut un vrai certificat.
ecrireEnv({ SQL_SERVEUR: serveur.split('\\')[0], ...(local ? { SQL_FAIRE_CONFIANCE_CERTIFICAT: 'oui' } : {}) });
console.log('\nBase prête. Étape suivante : npm run preparer, puis npm run creer-admin, puis npm start.');
