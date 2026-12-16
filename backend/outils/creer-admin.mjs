// Crée un compte d'administration. Le mot de passe est saisi ici, au clavier (masqué) : il ne passe ni par la ligne de commande ni par un fichier.
import { createInterface } from 'node:readline/promises';
import { stdin, stdout } from 'node:process';
import { Writable } from 'node:stream';
import { charger, problemes } from '../src/config.mjs';
import { fermer, ouvrir } from '../src/bd.mjs';
import * as depot from '../src/depot.mjs';
import { creerEmpreinteMotDePasse } from '../src/securite.mjs';
import { verifierPolitique } from '../src/lib/mdp.mjs';
import { ROLE_IDS, ROLES_ACCES } from '../src/lib/roles.mjs';

const cfg = charger();
const p = problemes(cfg); if (p.length) { console.error(p.join('\n')); process.exit(1); }
if (!stdin.isTTY) { console.error('Lancez cette commande dans un terminal interactif.'); process.exit(1); }

const question = async (texte, masque = false) => {
  const sortie = new Writable({ write(chunk, _e, cb) { if (!masque) stdout.write(chunk); cb(); } });
  const rl = createInterface({ input: stdin, output: sortie, terminal: true });
  stdout.write(texte);
  const r = await rl.question(''); rl.close(); if (masque) stdout.write('\n'); return r.trim();
};
try {
  await ouvrir(cfg.sql);
  const nom = await question('Nom complet : ');
  const email = (await question('E-mail (sert d’identifiant de connexion) : ')).toLowerCase();
  if (!/^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(email)) throw new Error('Adresse e-mail invalide.');
  const premier = (await depot.compterComptesAdmin()) === 0;
  const role = premier ? 'encadrant' : await question(`Rôle (${ROLE_IDS.join(', ')}) : `);
  if (!ROLE_IDS.includes(role)) throw new Error('Rôle inconnu.');
  const fonction = await question(`Fonction affichée (ex. ${ROLES_ACCES[role]}) : `);
  const m1 = await question('Mot de passe (14 caractères minimum, masqué) : ', true);
  const probleme = verifierPolitique(m1, [nom, email]); if (probleme) throw new Error(probleme);
  if (m1 !== await question('Confirmez le mot de passe : ', true)) throw new Error('Les deux mots de passe sont différents.');
  const { sel, empreinte } = await creerEmpreinteMotDePasse(m1);
  const id = await depot.creerCompteAdmin({ identifiant: nom || email, nom, fonction, email, sel, empreinte, roleAcces: role });
  await depot.ajouterAudit('console', 'compte_cree', id);
  console.log(`\nCompte créé (${ROLES_ACCES[role]}). À la première connexion, activez la double authentification dans « Mon compte ».`);
} catch (e) { console.error('\nÉchec :', e.number === 2627 || e.number === 2601 ? 'cet e-mail ou ce nom existe déjà.' : e.message); process.exitCode = 1; }
finally { await fermer(); }
