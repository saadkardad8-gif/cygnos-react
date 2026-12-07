import { z } from 'zod';
import { ANNEES, CAMPUS, DOMAINE_IDS, NIVEAUX } from './data';

const texte = (min: number, max: number, msgMin: string, msgMax = `Ce champ ne peut pas dépasser ${max} caractères.`) =>
  z.string({ error: msgMin }).trim().min(min, msgMin).max(max, msgMax);
const choix = <T extends [string, ...string[]]>(valeurs: T, msg: string) =>
  z.enum(valeurs, { error: msg });

export const candidatureSchema = z.object({
  nom: texte(3, 80, 'Veuillez saisir votre nom complet (au moins 3 caractères).')
    .refine(v => /\p{L}/u.test(v), 'Veuillez saisir votre nom complet (au moins 3 caractères).'),
  email: texte(5, 120, 'Veuillez saisir une adresse e-mail valide, par exemple prenom.nom@exemple.com.')
    .toLowerCase()
    .refine(v => /^[^\s@]+@[^\s@]+\.[^\s@]{2,}$/.test(v), 'Veuillez saisir une adresse e-mail valide, par exemple prenom.nom@exemple.com.'),
  telephone: texte(8, 24, 'Veuillez saisir un numéro de téléphone valide, par exemple 06 12 34 56 78.')
    .refine(v => /^\+?\d{8,15}$/.test(v.replace(/[\s.\-()]/g, '')), 'Veuillez saisir un numéro de téléphone valide, par exemple 06 12 34 56 78.'),
  campus: choix(CAMPUS as unknown as [string, ...string[]], 'Veuillez sélectionner votre campus.'),
  filiere: texte(2, 80, 'Veuillez indiquer votre filière d’études.'),
  annee: choix(ANNEES as unknown as [string, ...string[]], 'Veuillez sélectionner votre année d’études.'),
  niveau: choix(NIVEAUX.map(n => n.id) as unknown as [string, ...string[]], 'Veuillez sélectionner votre niveau en cybersécurité.'),
  motivation: texte(30, 1000, 'Expliquez votre motivation en au moins 30 caractères.', 'Votre motivation ne peut pas dépasser 1000 caractères.'),
  domaines: z.array(z.enum(DOMAINE_IDS, { error: 'Domaine inconnu.' }), { error: 'Sélectionnez au moins un domaine qui vous intéresse.' })
    .min(1, 'Sélectionnez au moins un domaine qui vous intéresse.').max(DOMAINE_IDS.length),
  /** Question facultative pour le bureau, envoyée avec la candidature (elle arrive dans les messages de l'administration). */
  question: z.string().trim().max(1000, 'Votre question ne peut pas dépasser 1000 caractères.')
    .refine(v => v === '' || v.length >= 10, 'Votre question doit contenir au moins 10 caractères, ou restez sur un champ vide.').default(''),
  /** Réponses facultatives aux questions du club, indexées par identifiant de question. */
  reponses: z.record(z.string().max(60), z.string().trim().max(500, 'Une réponse ne peut pas dépasser 500 caractères.'), { error: 'Réponses illisibles.' })
    .refine(r => Object.keys(r).length <= 40, 'Trop de réponses.').default({}),
  /** Case facultative : inscrit aussi l'adresse e-mail à la newsletter du club. */
  newsletter: z.boolean().default(false),
  consent: z.literal(true, { error: 'Vous devez accepter le traitement de vos informations pour envoyer votre candidature.' }),
  site: z.string().optional() // champ piège anti-robots : doit rester vide
});
export type CandidatureSaisie = z.infer<typeof candidatureSchema>;


export type Erreurs = Record<string, string>;
export function erreursParChamp(err: z.ZodError): Erreurs {
  const out: Erreurs = {};
  for (const i of err.issues) { const k = String(i.path[0] ?? 'general'); if (!out[k]) out[k] = i.message; }
  return out;
}
