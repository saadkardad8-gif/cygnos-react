// À ajouter au site Next.js (dépôt CYGNOS-) sous le nom src/app/api/faq-questions/route.ts.
// Lecture seule : renvoie les questions du formulaire de candidature, déjà visibles dans le code de la page d'accueil.
// Sans cette route, la version React masque la section « Questions du club » quand elle est reliée au serveur.
import { listerQuestionsFaq } from '@/lib/db';
import { reponse } from '@/lib/api';

export const runtime = 'nodejs';

export function GET() {
  return reponse({ questions: listerQuestionsFaq() });
}
