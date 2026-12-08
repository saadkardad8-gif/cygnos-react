// Petit utilitaire pour appeler l’API du club depuis les composants React.
// Les appels sont toujours faits sur le même site (/api/...) : en développement, Vite les transmet au serveur du club
// (variable API_URL), et en production c'est serveur.mjs qui le fait. Voir LISEZMOI.md.
export type Reponse<T = Record<string, unknown>> = { ok: boolean; status: number; data: T & { erreur?: string; erreurs?: Record<string, string> } };

export async function appel<T = Record<string, unknown>>(chemin: string, methode = 'GET', corps?: unknown): Promise<Reponse<T>> {
  try {
    const r = await fetch(chemin, {
      method: methode, credentials: 'same-origin',
      headers: corps !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: corps !== undefined ? JSON.stringify(corps) : undefined
    });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  } catch {
    return { ok: false, status: 0, data: { erreur: 'Impossible de joindre le serveur. Vérifiez votre connexion.' } as Reponse<T>['data'] };
  }
}

/** Adresse du serveur du club pour un hébergement sans serveur (GitHub Pages). Vide ailleurs : les appels restent sur le même site. */
export const SERVEUR_CLUB = (import.meta.env.VITE_SERVEUR_CLUB ?? '').replace(/\/+$/, '');

let sondage: Promise<boolean> | null = null;
/** Vrai si le site est relié au serveur du club (l'API répond en JSON). Sinon : mode démonstration. Le résultat est mémorisé. */
export const apiDisponible = (): Promise<boolean> => {
  sondage ??= fetch('/api/admin/moi', { credentials: 'same-origin' })
    .then(r => (r.headers.get('content-type') ?? '').includes('application/json'))
    .catch(() => false);
  return sondage;
};
export const dateHeureFr = (iso: string) => { const d = new Date(iso); return isNaN(d.getTime()) ? '' : d.toLocaleString('fr-FR', { dateStyle: 'medium', timeStyle: 'short' }); };
