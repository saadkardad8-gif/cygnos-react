import { useEffect, useRef, useState } from 'react';

/** Pluie de caractères verts façon « Matrix » : se lance avec la commande `matrix` du terminal ou la palette Ctrl+K, dure neuf secondes. */
export default function PluieMatrix() {
  const [actif, setActif] = useState(false);
  const cv = useRef<HTMLCanvasElement>(null);

  useEffect(() => {
    const lancer = () => { if (!matchMedia('(prefers-reduced-motion: reduce)').matches) setActif(true); };
    window.addEventListener('cygnos-matrix', lancer);
    return () => window.removeEventListener('cygnos-matrix', lancer);
  }, []);

  useEffect(() => {
    const canvas = cv.current; if (!actif || !canvas) return;
    const ctx = canvas.getContext('2d'); if (!ctx) return;
    const T = 16, signes = 'アイウエオカキクケコサシスセソタチツテトナニヌネノ0123456789ABCDEF<>/{}$#'.split('');
    let W = 0, H = 0, colonnes: number[] = [], raf = 0, dernier = 0;
    const taille = () => { W = canvas.width = innerWidth; H = canvas.height = innerHeight; colonnes = Array.from({ length: Math.ceil(W / T) }, () => Math.floor(Math.random() * -40)); };
    taille(); addEventListener('resize', taille);
    const debut = performance.now();
    const image = (t: number) => {
      raf = requestAnimationFrame(image);
      if (t - dernier < 50) return; dernier = t;
      ctx.fillStyle = 'rgba(5, 9, 19, 0.16)'; ctx.fillRect(0, 0, W, H);
      ctx.font = `${T}px "IBM Plex Mono", monospace`;
      colonnes.forEach((y, i) => {
        ctx.fillStyle = Math.random() < 0.06 ? '#e6ffc8' : '#94e04c';
        ctx.fillText(signes[Math.floor(Math.random() * signes.length)], i * T, y * T);
        colonnes[i] = y * T > H && Math.random() > 0.97 ? 0 : y + 1;
      });
    };
    raf = requestAnimationFrame(image);
    const fin = setTimeout(() => setActif(false), 9000);
    const echap = (e: KeyboardEvent) => { if (e.key === 'Escape') setActif(false); };
    addEventListener('keydown', echap);
    void debut;
    return () => { cancelAnimationFrame(raf); clearTimeout(fin); removeEventListener('resize', taille); removeEventListener('keydown', echap); };
  }, [actif]);

  if (!actif) return null;
  return <canvas ref={cv} className="pluie-matrix" aria-hidden="true" onClick={() => setActif(false)} />;
}
