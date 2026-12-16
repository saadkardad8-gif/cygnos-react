import { useCallback, useEffect, useRef, useState, type ReactNode } from 'react';
import { Container } from 'react-bootstrap';
import { SERVEUR_CLUB } from '@/lib/client';
import { ACTUALITES, EQUIPE, EVENEMENTS, RESSOURCES } from '@/lib/contenu';
import type { Actualite, EvenementListe, Membre, Ressource } from '@/lib/types';

export type Contenu = { actualites: Actualite[]; evenements: EvenementListe[]; equipe: Membre[]; ressources: Ressource[] };
const LOCAL: Contenu = { actualites: ACTUALITES, evenements: EVENEMENTS, equipe: EQUIPE, ressources: RESSOURCES };
let memoire: Contenu | null = null; // dernière réponse du serveur : évite de réafficher « Chargement… » à chaque page

async function lire(): Promise<Contenu> {
  try {
    const r = await fetch(`${SERVEUR_CLUB}/api/vitrine`, { credentials: 'omit', signal: AbortSignal.timeout(6000) });
    const d = await r.json() as Contenu;
    if (r.ok && [d.actualites, d.evenements, d.equipe, d.ressources].every(Array.isArray)) return (memoire = d);
  } catch { /* serveur injoignable : on garde ce que l'on a */ }
  return memoire ?? LOCAL;
}

/** Fournit les contenus gérés dans l'administration (serveur du club), ou ceux du code si le site n'y est pas relié. */
export default function AvecContenu({ children }: { children: (c: Contenu, actualiser: () => void) => ReactNode }) {
  const [contenu, setContenu] = useState<Contenu | null>(() => (SERVEUR_CLUB ? memoire : LOCAL));
  const attendait = useRef(contenu === null);
  const [version, setVersion] = useState(0);   // +1 = recharger les contenus depuis le serveur (bouton « Actualiser » du terminal)
  const actualiser = useCallback(() => setVersion(v => v + 1), []);
  useEffect(() => {
    if (!SERVEUR_CLUB) return;
    let actif = true;
    void lire().then(c => { if (actif) setContenu(c); });
    return () => { actif = false; };
  }, [version]);
  // La page a grandi après le chargement : on revient sur l'ancre demandée (ex. /evenements#arene).
  useEffect(() => {
    if (contenu && attendait.current) { attendait.current = false; if (location.hash) document.getElementById(location.hash.slice(1))?.scrollIntoView(); }
  }, [contenu]);

  if (!contenu) return <section className="sec"><Container><p role="status">Chargement…</p></Container></section>;
  return <>{children(contenu, actualiser)}</>;
}
