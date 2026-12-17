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
  plateforme: ['/plateforme', 'Plateforme'],
  portfolio: ['/portfolio', 'Portfolio cyber'],
  stages: ['/stages', 'Bourse de stages'],
  mentorat: ['/mentorat', 'Mentorat'],
  labs: ['/labs', 'Labs d’entraînement'],
  parcours: ['/parcours', 'Parcours 30 jours'],
  competition: ['/competition', 'Compétition inter-écoles'],
  audit: ['/audit-pme', 'Audit sécurité PME'],
  registre: ['/registre', 'Registre loi 09-08'],
  coffre: ['/coffre', 'Coffre de secrets'],
  formations: ['/formations', 'Formations et ateliers'],
  marque: ['/marque-blanche', 'Marque blanche'],
  certificats: ['/certificats', 'Certificats vérifiables'],
  rejoindre: ['/rejoindre', 'Rejoindre CYGNOS']
} as const;
export type Page = keyof typeof PAGES;
