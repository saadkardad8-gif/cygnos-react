// Lecture / écriture du fichier .env sans jamais afficher une valeur secrète.
import { existsSync, readFileSync, writeFileSync, chmodSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import { join } from 'node:path';

export const RACINE = join(fileURLToPath(new URL('.', import.meta.url)), '..');
export const CHEMIN_ENV = join(RACINE, '.env');
export function lireEnv() {
  const m = new Map();
  if (!existsSync(CHEMIN_ENV)) return m;
  for (const l of readFileSync(CHEMIN_ENV, 'utf8').split(/\r?\n/)) { const x = l.match(/^([A-Z0-9_]+)=(.*)$/); if (x) m.set(x[1], x[2]); }
  return m;
}
/** Met à jour les clés données en conservant le reste du fichier (et ses commentaires). */
export function ecrireEnv(valeurs) {
  let texte = existsSync(CHEMIN_ENV) ? readFileSync(CHEMIN_ENV, 'utf8') : readFileSync(join(RACINE, '.env.example'), 'utf8');
  for (const [k, v] of Object.entries(valeurs)) {
    const re = new RegExp(`^${k}=.*$`, 'm');
    texte = re.test(texte) ? texte.replace(re, () => `${k}=${v}`) : `${texte.replace(/\s*$/, '\n')}${k}=${v}\n`;
  }
  writeFileSync(CHEMIN_ENV, texte, { mode: 0o600 });
  try { chmodSync(CHEMIN_ENV, 0o600); } catch { /* Windows : les droits se règlent avec icacls (voir LISEZMOI) */ }
}
