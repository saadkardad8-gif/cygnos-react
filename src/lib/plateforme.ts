// Les 12 modules de la plateforme CYGNOS : titre, adresse, offre à laquelle ils appartiennent.
export type Offre = 'Gratuit' | 'Pro' | 'Établissement';
export type Module = { n: number; id: string; chemin: string; titre: string; accroche: string; offre: Offre };
export const MODULES: Module[] = [
  { n: 1, id: 'portfolio', chemin: '/portfolio', titre: 'Portfolio cyber', accroche: 'Ton profil public : compétences, drapeaux, liens. Un lien à envoyer aux recruteurs.', offre: 'Gratuit' },
  { n: 2, id: 'stages', chemin: '/stages', titre: 'Bourse de stages', accroche: 'Les offres de stage et d’alternance en cybersécurité, et un formulaire pour en publier.', offre: 'Pro' },
  { n: 3, id: 'mentorat', chemin: '/mentorat', titre: 'Mentorat', accroche: 'Réserve un créneau avec un ancien ou un professionnel.', offre: 'Pro' },
  { n: 4, id: 'labs', chemin: '/labs', titre: 'Labs d’entraînement', accroche: 'Quatre mini-machines vulnérables à attaquer sans risque, avec des indices.', offre: 'Pro' },
  { n: 5, id: 'parcours', chemin: '/parcours', titre: 'Parcours 30 jours', accroche: 'Un défi par jour, une série à ne pas casser, des badges.', offre: 'Pro' },
  { n: 6, id: 'competition', chemin: '/competition', titre: 'Compétition inter-écoles', accroche: 'Le classement des clubs et ta contribution personnelle.', offre: 'Pro' },
  { n: 7, id: 'audit', chemin: '/audit-pme', titre: 'Audit sécurité PME', accroche: 'Un questionnaire en français ou en arabe, un score et un plan d’action.', offre: 'Établissement' },
  { n: 8, id: 'registre', chemin: '/registre', titre: 'Registre loi 09-08', accroche: 'Tiens le registre des traitements de données et génère tes mentions légales.', offre: 'Établissement' },
  { n: 9, id: 'coffre', chemin: '/coffre', titre: 'Coffre de secrets', accroche: 'Un coffre de mots de passe chiffré dans ton navigateur par un mot de passe maître.', offre: 'Établissement' },
  { n: 10, id: 'formations', chemin: '/formations', titre: 'Formations et ateliers', accroche: 'Réserve un atelier animé par le club pour ton école ou ton entreprise.', offre: 'Pro' },
  { n: 11, id: 'marque', chemin: '/marque-blanche', titre: 'Marque blanche', accroche: 'Aux couleurs de ton école : nom, logo, couleurs, aperçu en direct.', offre: 'Établissement' },
  { n: 12, id: 'certificats', chemin: '/certificats', titre: 'Certificats vérifiables', accroche: 'Délivre une attestation et laisse n’importe qui en vérifier l’authenticité.', offre: 'Gratuit' }
];
export const OFFRES: { nom: Offre; prix: string; pour: string; inclus: string[] }[] = [
  { nom: 'Gratuit', prix: '0', pour: 'Un club, jusqu’à 50 membres', inclus: ['Site du club et candidatures', 'Portfolio cyber', 'Chasse au flag', 'Vérification de certificats'] },
  { nom: 'Pro', prix: '10 € par mois', pour: 'Clubs actifs et petites écoles', inclus: ['Tout le Gratuit', 'Labs, parcours 30 jours, compétition', 'Mentorat, bourse de stages, formations', 'Domaine personnalisé et statistiques'] },
  { nom: 'Établissement', prix: 'Sur devis', pour: 'Universités et entreprises', inclus: ['Tout le Pro', 'Marque blanche', 'Audit PME, registre 09-08, coffre de secrets', 'Support dédié'] }
];
export const parId = (id: string) => MODULES.find(m => m.id === id)!;
/** Adresse qui reçoit les demandes de formation (le webmaster du club). À changer ici si le contact évolue. */
export const CONTACT_CLUB = 'saad.kardad@edu.isga.ma';
