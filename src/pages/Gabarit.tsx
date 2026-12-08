import { useEffect, useRef } from 'react';
import { Navigate, Outlet, useLocation } from 'react-router-dom';
import BarreNavigation from '@/components/Navbar';
import PiedDePage from '@/components/Footer';
import Inclinaison from '@/components/Inclinaison';
import { PAGES, type Page } from '@/lib/pages';

/** Barre de navigation et pied de page communs ; seul le contenu change d'une page à l'autre. */
export default function Gabarit() {
  const { pathname, hash, key } = useLocation();
  const premier = useRef(true);
  // Anciennes adresses du type /#quiz (liens déjà partagés) : on les envoie vers la bonne page.
  const ancre = hash.slice(1);
  const ancienne = pathname === '/' && ancre !== 'accueil' && ancre in PAGES ? PAGES[ancre as Page][0] : pathname === '/' && ancre === 'arene' ? `${PAGES.evenements[0]}#arene` : null;

  useEffect(() => {
    const titre = Object.values(PAGES).find(([chemin]) => chemin === pathname.replace(/(.)\/$/, '$1'))?.[1];
    document.title = titre && pathname !== '/' ? `${titre} – CYGNOS` : 'CYGNOS – Club de cybersécurité de l’ISGA';
  }, [pathname]);

  useEffect(() => {
    const cible = hash && document.getElementById(hash.slice(1));
    if (cible) cible.scrollIntoView();
    else window.scrollTo({ top: 0, behavior: 'instant' });
    // Au changement de page, le lecteur d'écran repart du contenu.
    if (premier.current) premier.current = false;
    else document.getElementById('contenu')?.focus({ preventScroll: true });
  }, [pathname, hash, key]);

  if (ancienne) return <Navigate to={ancienne} replace />;
  return (
    <>
      <BarreNavigation />
      <main id="contenu" className="page" tabIndex={-1}>
        <Outlet />
      </main>
      <PiedDePage />
      <Inclinaison />
    </>
  );
}
