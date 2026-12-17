import { useCallback, useEffect, useState } from 'react';

const PREFIXE = 'cygnos-';
export function lire<T>(cle: string, defaut: T): T {
  try { const v = localStorage.getItem(PREFIXE + cle); return v ? (JSON.parse(v) as T) : defaut; } catch { return defaut; }
}
export function ecrire(cle: string, valeur: unknown) {
  try { localStorage.setItem(PREFIXE + cle, JSON.stringify(valeur)); } catch { /* stockage plein ou interdit : on continue sans sauvegarde */ }
}
/** Comme useState, mais la valeur survit au rechargement (localStorage de ce navigateur). */
export function useStockage<T>(cle: string, defaut: T): [T, (v: T | ((p: T) => T)) => void] {
  const [valeur, setValeur] = useState<T>(() => lire(cle, defaut));
  const maj = useCallback((v: T | ((p: T) => T)) => setValeur(p => { const n = typeof v === 'function' ? (v as (p: T) => T)(p) : v; ecrire(cle, n); return n; }), [cle]);
  useEffect(() => { const f = (e: StorageEvent) => { if (e.key === PREFIXE + cle) setValeur(lire(cle, defaut)); }; window.addEventListener('storage', f); return () => window.removeEventListener('storage', f); }, [cle]); // eslint-disable-line react-hooks/exhaustive-deps
  return [valeur, maj];
}
export function telecharger(nom: string, contenu: string | Blob, type = 'text/plain;charset=utf-8') {
  const blob = contenu instanceof Blob ? contenu : new Blob([contenu], { type });
  const url = URL.createObjectURL(blob);
  const a = document.createElement('a'); a.href = url; a.download = nom; document.body.appendChild(a); a.click(); a.remove();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
export const nomFichier = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').replace(/[^\w]+/g, '-').replace(/^-|-$/g, '').toLowerCase().slice(0, 40) || 'fichier';
/** Adresse web sûre : seulement http(s), sinon chaîne vide (empêche les liens javascript:). */
export const lienSur = (u: string) => { try { const x = new URL(u.trim()); return x.protocol === 'https:' || x.protocol === 'http:' ? x.href : ''; } catch { return ''; } };
export const base64url = {
  encoder: (o: unknown) => { const b = new TextEncoder().encode(JSON.stringify(o)); let s = ''; b.forEach(c => (s += String.fromCharCode(c))); return btoa(s).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, ''); },
  decoder: <T,>(t: string): T | null => { try { const s = atob(t.replace(/-/g, '+').replace(/_/g, '/')); return JSON.parse(new TextDecoder().decode(Uint8Array.from(s, c => c.charCodeAt(0)))) as T; } catch { return null; } }
};
