// Types des contenus (mêmes formes que la base de données de la version Next.js).
import type { Difficulte, Statut } from './data';
import type { RoleAcces } from './roles';

export type Candidature = {
  id: string; creeLe: string; statut: Statut; nom: string; email: string; telephone: string;
  campus: string; filiere: string; annee: string; niveau: string; motivation: string; domaines: string[];
  /** Réponses écrites aux questions du club (formulaire de candidature). */
  reponses: { question: string; texte: string }[];
};

export type Evenement = { id: string; titre: string; type: string; date: string; lieu: string; description: string; places: number };

export type EvenementListe = Evenement & { inscrits: number };

export type Inscrit = { id: string; nom: string; email: string; creeLe: string };

export type ReponseFaq = { id: string; creeLe: string; texte: string };

export type QuestionFaq = { id: string; question: string };

export type QuestionFaqAdmin = QuestionFaq & { reponses: ReponseFaq[] };

export type OptionSondage = { id: string; libelle: string; actif: boolean; votes: number };

export type Membre = { id: string; nom: string; role: string; prenom?: string; email?: string; presentation?: string };

export type CompteAdmin = { id: string; membreId: string; nom: string; role: string; identifiant: string; email: string; creeLe: string; roleAcces: RoleAcces; totpActif: boolean };

export type Actualite = { id: string; titre: string; contenu: string; publie: boolean; creeLe: string; auteur: string };

export type MessageContact = { id: string; creeLe: string; nom: string; email: string; sujet: string; message: string; lu: boolean };

export type Defi = { id: string; titre: string; categorie: string; difficulte: Difficulte; points: number; description: string; publie: boolean };

export type Resolution = { id: string; defiId: string; defiTitre: string; participant: string; creeLe: string };

export type LigneClassement = { participant: string; points: number; defis: number };

export type Ressource = { id: string; titre: string; url: string; categorie: string; type: string; niveau: string; description: string };

export type LigneJournal = { seq: number; creeLe: string; acteur: string; action: string; cible: string };

export type Abonne = { id: string; email: string; creeLe: string; statut: 'en_attente' | 'actif'; verifie: boolean };
