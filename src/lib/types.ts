// Types des contenus affichés sur le site (mêmes formes que la base de données de la version Next.js).
export type Actualite = { id: string; titre: string; contenu: string; creeLe: string };
export type Evenement = { id: string; titre: string; type: string; date: string; lieu: string; description: string; places: number };
export type EvenementListe = Evenement & { inscrits: number };
export type Ressource = { id: string; titre: string; url: string; categorie: string; type: string; niveau: string; description: string };
export type Membre = { id: string; nom: string; role: string; prenom?: string; email?: string; presentation?: string };
export type QuestionFaq = { id: string; question: string };
