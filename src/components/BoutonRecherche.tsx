/** Ouvre la palette de commandes (même chose que Ctrl+K). */
export default function BoutonRecherche({ className = '' }: { className?: string }) {
  const mac = typeof navigator !== 'undefined' && /Mac|iPhone|iPad/.test(navigator.platform);
  return (
    <button type="button" className={`bouton-theme bouton-recherche ${className}`.trim()} onClick={() => window.dispatchEvent(new Event('cygnos-palette'))}
      aria-label="Rechercher une page ou une action" aria-keyshortcuts="Control+K Meta+K">
      <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true"><circle cx="11" cy="11" r="7" /><path d="m20 20-3.5-3.5" /></svg>
      <kbd className="d-none d-xxl-inline">{mac ? '⌘' : 'Ctrl'} K</kbd>
    </button>
  );
}
