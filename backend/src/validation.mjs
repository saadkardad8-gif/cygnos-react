// Validation de toutes les entrées : le serveur ne fait confiance à rien de ce que le navigateur envoie.
import { z } from 'zod';
import { ROLE_IDS } from './lib/roles.mjs';

export const CAMPUS = ['Casablanca', 'Rabat', 'Marrakech', 'Fès', 'Autre campus'];
export const ANNEES = ['1re année', '2e année', '3e année', '4e année', '5e année', 'Autre'];
export const NIVEAUX = ['debutant', 'intermediaire', 'avance'];
export const TYPES_EVT = ['Atelier', 'Conférence', 'Compétition', 'Sensibilisation', 'Autre'];
export const TYPES_RESSOURCE = ['Cours', 'Outil', 'Vidéo', 'Livre', 'Article', 'Plateforme'];
export const STATUTS = ['nouvelle', 'en_cours', 'acceptee', 'refusee'];
export const DOMAINE_IDS = ['pentest', 'reseau', 'crypto', 'web', 'forensique', 'osint', 'reverse'];

const EMAIL = /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/;
const MSG_EMAIL = 'Veuillez saisir une adresse e-mail valide, par exemple prenom.nom@exemple.com.';
const texte = (min, max, msgMin, msgMax = `Ce champ ne peut pas dépasser ${max} caractères.`) => z.string({ error: msgMin }).trim().min(min, msgMin).max(max, msgMax);
const choix = (valeurs, msg) => z.enum(valeurs, { error: msg });
const email = () => texte(5, 120, MSG_EMAIL).toLowerCase().refine(v => EMAIL.test(v), MSG_EMAIL);
const sansControle = v => !/[\u0000-\u0008\u000b\u000c\u000e-\u001f\u007f]/.test(v);   // pas de caractères de contrôle cachés

export const candidatureSchema = z.object({
  nom: texte(3, 80, 'Veuillez saisir votre nom complet (au moins 3 caractères).').refine(v => /\p{L}/u.test(v) && sansControle(v), 'Veuillez saisir votre nom complet (au moins 3 caractères).'),
  email: email(),
  telephone: texte(8, 24, 'Veuillez saisir un numéro de téléphone valide, par exemple 06 12 34 56 78.').refine(v => /^\+?\d{8,15}$/.test(v.replace(/[\s.\-()]/g, '')), 'Veuillez saisir un numéro de téléphone valide, par exemple 06 12 34 56 78.'),
  campus: choix(CAMPUS, 'Veuillez sélectionner votre campus.'),
  filiere: texte(2, 80, 'Veuillez indiquer votre filière d’études.'),
  annee: choix(ANNEES, 'Veuillez sélectionner votre année d’études.'),
  niveau: choix(NIVEAUX, 'Veuillez sélectionner votre niveau en cybersécurité.'),
  motivation: texte(30, 1000, 'Expliquez votre motivation en au moins 30 caractères.', 'Votre motivation ne peut pas dépasser 1000 caractères.'),
  domaines: z.array(choix(DOMAINE_IDS, 'Domaine inconnu.'), { error: 'Sélectionnez au moins un domaine qui vous intéresse.' }).min(1, 'Sélectionnez au moins un domaine qui vous intéresse.').max(DOMAINE_IDS.length),
  question: z.string().trim().max(1000, 'Votre question ne peut pas dépasser 1000 caractères.').refine(v => v === '' || v.length >= 10, 'Votre question doit contenir au moins 10 caractères, ou restez sur un champ vide.').default(''),
  consent: z.literal(true, { error: 'Vous devez accepter le traitement de vos informations pour envoyer votre candidature.' }),
  site: z.string().optional()   // champ piège anti-robots : doit rester vide
}).passthrough();

export const contactSchema = z.object({
  nom: texte(2, 80, 'Veuillez saisir votre nom.'),
  email: email(),
  sujet: texte(3, 120, 'Indiquez le sujet de votre message (au moins 3 caractères).'),
  message: texte(20, 2000, 'Votre message doit contenir au moins 20 caractères.', 'Votre message ne peut pas dépasser 2000 caractères.'),
  consent: z.literal(true, { error: 'Vous devez accepter que le club utilise ces informations pour vous répondre.' }),
  site: z.string().optional()
});
export const statutSchema = z.object({ statut: choix(STATUTS, 'Statut inconnu.') });
export const luSchema = z.object({ lu: z.boolean() });

export const evenementSchema = z.object({
  titre: texte(3, 120, 'Veuillez saisir un titre d’au moins 3 caractères.'),
  type: choix(TYPES_EVT, 'Type d’événement inconnu.'),
  date: z.string().trim().refine(v => v === '' || (/^\d{4}-\d{2}-\d{2}$/.test(v) && !Number.isNaN(Date.parse(v))), 'La date doit être au format AAAA-MM-JJ.').default(''),
  lieu: z.string().trim().max(80, 'Le lieu ne peut pas dépasser 80 caractères.').default(''),
  description: z.string().trim().max(300, 'La description ne peut pas dépasser 300 caractères.').default(''),
  places: z.number({ error: 'Indiquez un nombre de places.' }).int('Indiquez un nombre entier.').min(0, 'Le nombre de places ne peut pas être négatif.').max(500, '500 places au maximum.').default(0)
});
export const membreSchema = z.object({
  prenom: z.string().trim().max(40, 'Le prénom ne peut pas dépasser 40 caractères.').default(''),
  nom: z.string().trim().max(80, 'Le nom ne peut pas dépasser 80 caractères.').default(''),
  role: texte(2, 80, 'Veuillez indiquer la fonction du membre.'),
  email: z.string().trim().toLowerCase().max(120, 'L’adresse e-mail ne peut pas dépasser 120 caractères.').refine(x => x === '' || EMAIL.test(x), MSG_EMAIL).default(''),
  presentation: z.string().trim().max(300, 'La présentation ne peut pas dépasser 300 caractères.').default('')
}).transform(m => ({ ...m, nom: m.prenom ? `${m.prenom} ${m.nom}`.trim() : m.nom }));
export const actualiteSchema = z.object({
  titre: texte(3, 120, 'Veuillez saisir un titre d’au moins 3 caractères.'),
  contenu: texte(10, 2000, 'Le texte doit contenir au moins 10 caractères.', 'Le texte ne peut pas dépasser 2000 caractères.'),
  publie: z.boolean({ error: 'Valeur invalide.' }).default(true)
});
export const ressourceSchema = z.object({
  titre: texte(3, 120, 'Veuillez saisir un titre d’au moins 3 caractères.'),
  url: z.string({ error: 'Saisissez un lien complet qui commence par https://' }).trim().max(300, 'Le lien ne peut pas dépasser 300 caractères.')
    .refine(v => { try { const u = new URL(v); return u.protocol === 'https:' || u.protocol === 'http:'; } catch { return false; } }, 'Saisissez un lien complet qui commence par https://'),
  categorie: choix(DOMAINE_IDS, 'Catégorie inconnue.'),
  type: choix(TYPES_RESSOURCE, 'Type inconnu.'),
  niveau: choix(NIVEAUX, 'Niveau inconnu.'),
  description: z.string().trim().max(240, 'La description ne peut pas dépasser 240 caractères.').default('')
});
export const chasseSchema = z.object({
  pseudo: z.string({ error: 'Choisissez un pseudo.' }).trim().refine(v => /^[\p{L}\p{N}_-]{3,20}$/u.test(v), 'Le pseudo fait 3 à 20 caractères : lettres, chiffres, tiret et tiret bas.'),
  drapeaux: z.array(z.string().max(80), { error: 'Drapeaux illisibles.' }).max(20, 'Trop de drapeaux.'),
  site: z.string().optional()
});
export const connexionSchema = z.object({
  identifiant: z.string().trim().min(1).max(254), motDePasse: z.string().min(1).max(256),
  code: z.string().trim().max(12).optional(), souvenir: z.boolean().optional()
});
export const motDePasseSchema = z.object({
  actuel: z.string().min(1).max(256),
  nouveau: z.string().min(14, 'Le nouveau mot de passe doit contenir au moins 14 caractères.').max(128, 'Le mot de passe ne peut pas dépasser 128 caractères.')
});
export const deuxFaSchema = z.discriminatedUnion('action', [
  z.object({ action: z.literal('preparer') }),
  z.object({ action: z.literal('activer'), code: z.string().trim().min(6).max(12) }),
  z.object({ action: z.literal('desactiver'), motDePasse: z.string().min(1).max(256), code: z.string().trim().min(6).max(12) })
]);
export const roleSchema = z.enum(ROLE_IDS);

export function erreursParChamp(err) {
  const out = {};
  for (const i of err.issues) { const k = String(i.path[0] ?? 'general'); if (!out[k]) out[k] = i.message; }
  return out;
}
