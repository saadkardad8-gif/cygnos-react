import { lire } from './stockage';

export type Marque = { actif: boolean; nom: string; slogan: string; logo: string; couleur: string };
export const MARQUE_DEFAUT: Marque = { actif: false, nom: '', slogan: '', logo: '', couleur: '#94e04c' };
const HEX = /^#[0-9a-fA-F]{6}$/;

const lum = (hex: string) => { const [r, g, b] = [1, 3, 5].map(i => parseInt(hex.slice(i, i + 2), 16) / 255).map(c => (c <= 0.03928 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4)); return 0.2126 * r + 0.7152 * g + 0.0722 * b; };
/** Rapport de contraste WCAG entre deux couleurs #rrggbb. */
export const contraste = (a: string, b: string) => { const [x, y] = [lum(a), lum(b)].sort((p, q) => q - p); return (x + 0.05) / (y + 0.05); };
/** Version plus claire de la couleur, pour les survols (mélange avec du blanc). */
export const eclaircir = (hex: string, t = 0.3) => '#' + [1, 3, 5].map(i => Math.round(parseInt(hex.slice(i, i + 2), 16) * (1 - t) + 255 * t).toString(16).padStart(2, '0')).join('');

/** Applique (ou retire) la couleur de la marque sur tout le site. Appelé au démarrage et à chaque modification. */
export function appliquerMarque(m: Marque = lire<Marque>('marque', MARQUE_DEFAUT)) {
  const s = document.documentElement.style;
  const noms = ['--cy-lime', '--cy-lime-vif', '--cy-vert-t', '--cy-vert-vif-t'];
  if (!m.actif || !HEX.test(m.couleur)) { noms.forEach(n => s.removeProperty(n)); return; }
  s.setProperty('--cy-lime', m.couleur); s.setProperty('--cy-vert-t', m.couleur);
  s.setProperty('--cy-lime-vif', eclaircir(m.couleur)); s.setProperty('--cy-vert-vif-t', eclaircir(m.couleur));
}
export const couleurValide = (c: string) => HEX.test(c);
