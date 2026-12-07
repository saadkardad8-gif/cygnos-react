// Contenus affichés sur la page d'accueil : mêmes textes que ceux de départ du site Next.js.
// Dans la version Next.js ils viennent de la base de données et se modifient depuis l'administration.
import { EQUIPE_DEFAUT, EVENEMENTS_DEFAUT } from './data';
import { QUESTIONS_FAQ_DEFAUT } from './faq';
import type { Actualite, EvenementListe, Membre, QuestionFaq, Ressource } from './types';

export const ACTUALITES: Actualite[] = [
  {
    id: 'actu-monde', creeLe: '2026-01-15T09:00:00.000Z', publie: true, auteur: 'Bureau du club', titre: 'La cybersécurité dans le monde',
    contenu: 'Une attaque ne s’arrête pas aux frontières : une faille découverte à l’autre bout du monde peut toucher une entreprise marocaine le jour même. Partout, les organisations cherchent des personnes qui savent défendre. C’est ce que CYGNOS aide à apprendre.\n\n'
      + '• 4,44 M$ : coût moyen d’une fuite de données dans le monde en 2025, selon IBM. Il faut en moyenne 241 jours pour la repérer et la contenir.\n'
      + '• 95 % : des professionnels interrogés par ISC2 en 2025 (16 029 réponses) signalent au moins un manque de compétences dans leur équipe.\n'
      + '• 97,5 / 100 : score du Maroc à l’indice mondial de cybersécurité 2024 de l’UIT (Tier 1, la catégorie la plus élevée). La moyenne mondiale est de 65,7.\n\n'
      + 'Sources : IBM, Cost of a Data Breach 2025 · ISC2, Cybersecurity Workforce Study 2025 · UIT, Global Cybersecurity Index 2024.'
  },
  {
    id: 'actu-bienvenue', creeLe: '2026-01-05T09:00:00.000Z', publie: true, auteur: 'Bureau du club', titre: 'Bienvenue sur le site du club CYGNOS',
    contenu: 'Le club de cybersécurité de l’ISGA a un nouveau site : candidature en ligne, événements, défis CTF, ressources pour apprendre et formulaire de contact. Les actualités du club seront publiées ici.'
  }
];

export const EVENEMENTS: EvenementListe[] = EVENEMENTS_DEFAUT.map((e, i) => ({ ...e, id: `evt-${i}`, places: 0, inscrits: 0 }));

export const RESSOURCES: Ressource[] = [
  { titre: 'OverTheWire : Bandit', url: 'https://overthewire.org/wargames/bandit/', categorie: 'reseau', type: 'Plateforme', niveau: 'debutant', description: 'Des niveaux à franchir en ligne de commande pour apprendre Linux et les bases de la sécurité.' },
  { titre: 'picoCTF', url: 'https://picoctf.org/', categorie: 'pentest', type: 'Plateforme', niveau: 'debutant', description: 'Des défis CTF pour débutants, gratuits, avec un parcours progressif.' },
  { titre: 'Root Me', url: 'https://www.root-me.org/', categorie: 'web', type: 'Plateforme', niveau: 'intermediaire', description: 'Plateforme française de défis : web, cryptographie, forensique, rétro-ingénierie.' },
  { titre: 'OWASP Top 10', url: 'https://owasp.org/www-project-top-ten/', categorie: 'web', type: 'Article', niveau: 'debutant', description: 'Les dix risques les plus courants des applications web, expliqués simplement.' },
  { titre: 'CyberChef', url: 'https://gchq.github.io/CyberChef/', categorie: 'crypto', type: 'Outil', niveau: 'debutant', description: 'Encoder, décoder, chiffrer et analyser des données dans le navigateur.' },
  { titre: 'Wireshark : documentation', url: 'https://www.wireshark.org/docs/', categorie: 'reseau', type: 'Outil', niveau: 'intermediaire', description: 'Capturer et analyser le trafic réseau.' },
  { titre: 'Ghidra', url: 'https://ghidra-sre.org/', categorie: 'reverse', type: 'Outil', niveau: 'avance', description: 'Le logiciel libre de rétro-ingénierie de la NSA pour lire du code compilé.' }
].map((r, i) => ({ ...r, id: `res-${i}` }));

const FICHES: Record<string, { prenom: string; email: string }> = {
  'Mehdi Boutaibi': { prenom: 'Mehdi', email: 'mehdi.boutaibi@edu.isga.ma' },
  'Lahcen Aitibourek': { prenom: 'Lahcen', email: 'lahcen.aitibourek@isga.ma' },
  'Saad Kardad': { prenom: 'Saad', email: 'saad.kardad@edu.isga.ma' },
  'Zakariyaa Raoudi': { prenom: 'Zakariyaa', email: 'zakariyaa.raoudi@edu.isga.ma' },
  'El Karmani Ismail': { prenom: 'Ismail', email: '' }
};
export const EQUIPE: Membre[] = EQUIPE_DEFAUT.map((m, i) => ({ ...m, id: `membre-${i}`, ...FICHES[m.nom] }));

export const QUESTIONS_FAQ: QuestionFaq[] = QUESTIONS_FAQ_DEFAUT.map((question, i) => ({ id: `faq-${i}`, question }));
