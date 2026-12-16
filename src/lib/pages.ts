// Adresse et titre de chaque page publique. Le menu, le pied de page et le routeur s'appuient sur cette liste.
export const PAGES = {
  accueil: ['/', 'Accueil'],
  apropos: ['/a-propos', 'À propos'],
  domaines: ['/domaines', 'Nos domaines'],
  evenements: ['/evenements', 'Événements'],
  cyberlab: ['/cyber-lab', 'Cyber Lab'],
  equipe: ['/equipe', 'Notre équipe'],
  actualites: ['/actualites', 'Actualités'],
  ressources: ['/ressources', 'Ressources'],
  quiz: ['/quiz', 'Quiz'],
  chasse: ['/chasse', 'Chasse au flag'],
  rejoindre: ['/rejoindre', 'Rejoindre CYGNOS']
} as const;
export type Page = keyof typeof PAGES;
