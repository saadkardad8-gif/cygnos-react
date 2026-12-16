import { useCallback, useEffect, useMemo, useRef, useState } from 'react';
import { useLocation, useNavigate } from 'react-router-dom';
import { PAGES } from '@/lib/pages';
import { basculerTheme } from './BoutonTheme';
import { installer, peutInstaller } from '@/lib/installer';
import { useToast } from './ToastProvider';

type Entree = { id: string; titre: string; detail: string; mots: string; action: () => void };
const sansAccent = (s: string) => s.normalize('NFD').replace(/[\u0300-\u036f]/g, '').toLowerCase();

/** Palette de commandes (Ctrl+K, ⌘K ou « / ») : on tape quelques lettres pour aller à une page ou lancer une action. */
export default function Palette() {
  const [ouvert, setOuvert] = useState(false);
  const [requete, setRequete] = useState('');
  const [actif, setActif] = useState(0);
  const champ = useRef<HTMLInputElement>(null);
  const avant = useRef<HTMLElement | null>(null);
  const navigue = useNavigate();
  const { pathname } = useLocation();
  const notifier = useToast();

  const fermer = useCallback(() => { setOuvert(false); avant.current?.focus?.(); }, []);
  const ouvrir = useCallback(() => { avant.current = document.activeElement as HTMLElement | null; setRequete(''); setActif(0); setOuvert(true); }, []);

  useEffect(() => {
    const touche = (e: KeyboardEvent) => {
      if ((e.ctrlKey || e.metaKey) && e.key.toLowerCase() === 'k') { e.preventDefault(); if (ouvert) fermer(); else ouvrir(); return; }
      const cible = e.target as HTMLElement | null;
      const saisie = cible && (/^(INPUT|TEXTAREA|SELECT)$/.test(cible.tagName) || cible.isContentEditable);
      if (e.key === '/' && !saisie && !ouvert && !e.ctrlKey && !e.metaKey && !e.altKey) { e.preventDefault(); ouvrir(); }
    };
    window.addEventListener('keydown', touche);
    window.addEventListener('cygnos-palette', ouvrir);
    return () => { window.removeEventListener('keydown', touche); window.removeEventListener('cygnos-palette', ouvrir); };
  }, [ouvert, ouvrir, fermer]);

  useEffect(() => { if (ouvert) champ.current?.focus(); }, [ouvert]);

  const entrees = useMemo<Entree[]>(() => {
    const aller = (chemin: string) => () => navigue(chemin);
    const pages = (Object.keys(PAGES) as (keyof typeof PAGES)[]).map<Entree>(id => ({ id: `page-${id}`, titre: PAGES[id][1], detail: 'Page', mots: id, action: aller(PAGES[id][0]) }));
    return [
      ...pages,
      { id: 'arene', titre: 'Cyber Arena', detail: 'Défis CTF', mots: 'ctf defis arena challenge', action: aller(`${PAGES.evenements[0]}#arene`) },
      { id: 'theme', titre: 'Changer de thème (clair / sombre)', detail: 'Action', mots: 'mode clair sombre theme couleur', action: () => { basculerTheme(); } },
      { id: 'haut', titre: 'Retour en haut de la page', detail: 'Action', mots: 'haut top monter', action: () => window.scrollTo({ top: 0, behavior: 'smooth' }) },
      { id: 'lien', titre: 'Copier le lien de cette page', detail: 'Action', mots: 'copier partager adresse url', action: () => { navigator.clipboard?.writeText(location.href).then(() => notifier('Lien copié.'), () => notifier(location.href, 'alerte')); } },
      { id: 'matrix', titre: 'Lancer la pluie Matrix', detail: 'Surprise', mots: 'matrix pluie easter egg', action: () => window.dispatchEvent(new Event('cygnos-matrix')) },
      ...(peutInstaller() ? [{ id: 'installer', titre: 'Installer l’application', detail: 'Action', mots: 'installer application pwa telephone', action: () => { void installer(); } }] : []),
      { id: 'admin', titre: 'Administration', detail: 'Réservé au bureau', mots: 'admin connexion bureau', action: aller('/admin') }
    ];
  }, [navigue, notifier]);

  const resultats = useMemo(() => {
    const mots = sansAccent(requete).split(/\s+/).filter(Boolean);
    return mots.length ? entrees.filter(e => { const s = sansAccent(`${e.titre} ${e.detail} ${e.mots}`); return mots.every(m => s.includes(m)); }) : entrees;
  }, [entrees, requete]);
  useEffect(() => setActif(0), [requete]);
  useEffect(() => { document.getElementById(`palette-opt-${actif}`)?.scrollIntoView({ block: 'nearest' }); }, [actif]);

  const choisir = (e: Entree | undefined) => { if (!e) return; setOuvert(false); e.action(); };
  const clavier = (e: React.KeyboardEvent) => {
    if (e.key === 'Escape') { e.preventDefault(); fermer(); }
    else if (e.key === 'ArrowDown') { e.preventDefault(); setActif(a => Math.min(a + 1, Math.max(resultats.length - 1, 0))); }
    else if (e.key === 'ArrowUp') { e.preventDefault(); setActif(a => Math.max(a - 1, 0)); }
    else if (e.key === 'Enter') { e.preventDefault(); choisir(resultats[actif]); }
    else if (e.key === 'Tab') { e.preventDefault(); champ.current?.focus(); }   // le focus reste dans la palette
  };

  if (!ouvert) return null;
  return (
    <div className="palette-fond" onMouseDown={e => { if (e.target === e.currentTarget) fermer(); }}>
      <div className="palette" role="dialog" aria-modal="true" aria-label="Recherche rapide" onKeyDown={clavier} data-page={pathname}>
        <input ref={champ} className="palette-champ" value={requete} onChange={e => setRequete(e.target.value)} placeholder="Aller à une page ou lancer une action…"
          role="combobox" aria-expanded="true" aria-controls="palette-liste" aria-activedescendant={resultats.length ? `palette-opt-${actif}` : undefined} aria-autocomplete="list"
          autoComplete="off" autoCapitalize="none" autoCorrect="off" spellCheck={false} />
        <ul className="palette-liste" id="palette-liste" role="listbox" aria-label="Résultats">
          {resultats.length ? resultats.map((e, i) => (
            <li key={e.id} id={`palette-opt-${i}`} role="option" aria-selected={i === actif} className={i === actif ? 'actif' : undefined}
              onMouseMove={() => setActif(i)} onClick={() => choisir(e)}>
              <span>{e.titre}</span><small>{e.detail}</small>
            </li>
          )) : <li className="palette-vide" role="option" aria-selected="false" aria-disabled="true">Aucun résultat pour « {requete} ».</li>}
        </ul>
        <p className="palette-aide" aria-hidden="true">↑ ↓ pour choisir · Entrée pour ouvrir · Échap pour fermer</p>
      </div>
    </div>
  );
}
