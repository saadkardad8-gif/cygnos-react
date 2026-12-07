// Petit utilitaire pour appeler l’API depuis les composants React.
// VITE_API_URL : adresse du serveur du club (par exemple https://cygnos-production.up.railway.app). Vide = mode démonstration.
export const API_URL = ((import.meta.env.VITE_API_URL as string | undefined) ?? '').replace(/\/+$/, '');
export const MODE_DEMO = API_URL === '';

export type Reponse<T = Record<string, unknown>> = { ok: boolean; status: number; data: T & { erreur?: string; erreurs?: Record<string, string> } };

export async function appel<T = Record<string, unknown>>(chemin: string, methode = 'GET', corps?: unknown): Promise<Reponse<T>> {
  try {
    const r = await fetch(API_URL + chemin, {
      method: methode, credentials: 'include',
      headers: corps !== undefined ? { 'Content-Type': 'application/json' } : undefined,
      body: corps !== undefined ? JSON.stringify(corps) : undefined
    });
    const data = await r.json().catch(() => ({}));
    return { ok: r.ok, status: r.status, data };
  } catch {
    return { ok: false, status: 0, data: { erreur: 'Impossible de joindre le serveur. Vérifiez votre connexion.' } as Reponse<T>['data'] };
  }
}
