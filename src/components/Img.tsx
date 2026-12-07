import type { ImgHTMLAttributes } from 'react';
import { chemin } from '@/lib/base';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src: string; alt: string; width: number; height: number; priority?: boolean };

/** Remplace next/image : une simple balise <img>, avec les dimensions pour éviter les décalages de mise en page. */
export default function Image({ priority, loading, src, ...props }: Props) {
  return <img {...props} src={src.startsWith('/') ? chemin(src) : src} loading={loading ?? (priority ? 'eager' : 'lazy')} decoding="async" />;
}
