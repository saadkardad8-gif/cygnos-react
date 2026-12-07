/** Adresse d'un fichier du dossier public/, en tenant compte du sous-dossier de publication (GitHub Pages). */
export const chemin = (p: string) => import.meta.env.BASE_URL + p.replace(/^\//, '');
