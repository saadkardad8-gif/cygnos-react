// Prépare .env : génère DATA_KEY et SESSION_SECRET s'ils manquent. N'écrase jamais une clé existante (sinon les données chiffrées seraient perdues).
import { randomBytes } from 'node:crypto';
import { ecrireEnv, lireEnv } from './env.mjs';

const env = lireEnv();
const ajouts = {};
if (!/^[0-9a-f]{64}$/i.test(env.get('DATA_KEY') ?? '')) ajouts.DATA_KEY = randomBytes(32).toString('hex');
if ((env.get('SESSION_SECRET') ?? '').length < 32) ajouts.SESSION_SECRET = randomBytes(48).toString('base64url');
ecrireEnv(ajouts);
console.log(Object.keys(ajouts).length ? `Fichier .env prêt. Clés créées : ${Object.keys(ajouts).join(', ')} (valeurs non affichées).` : 'Fichier .env déjà complet : rien n’a été modifié.');
console.log('\n⚠  SAUVEGARDEZ DATA_KEY À PART (gestionnaire de mots de passe, clé USB). Si elle est perdue, les candidatures et messages chiffrés sont définitivement illisibles.');
