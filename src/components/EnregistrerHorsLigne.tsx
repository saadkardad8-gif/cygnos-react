import { useEffect } from 'react';

/** Installe le service worker qui affiche la page « hors ligne » quand le site est injoignable ou arrêté. Nécessite HTTPS (ou localhost). */
export default function EnregistrerHorsLigne() {
  useEffect(() => {
    if (!import.meta.env.PROD || !('serviceWorker' in navigator)) return;
    const base = import.meta.env.BASE_URL;   // « / » sur Railway, « /cygnos-react/ » sur GitHub Pages
    const enregistrer = () => { navigator.serviceWorker.register(`${base}sw.js`, { scope: base, updateViaCache: 'none' }).catch(() => { /* navigation privée, HTTP… : le site fonctionne sans */ }); };
    if (document.readyState === 'complete') enregistrer(); else window.addEventListener('load', enregistrer, { once: true });
    return () => window.removeEventListener('load', enregistrer);
  }, []);
  return null;
}
