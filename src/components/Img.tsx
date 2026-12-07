import type { ImgHTMLAttributes } from 'react';

type Props = Omit<ImgHTMLAttributes<HTMLImageElement>, 'src'> & { src: string; alt: string; width: number; height: number; priority?: boolean };

/** Remplace next/image : une simple balise <img>, avec les dimensions pour éviter les décalages de mise en page. */
export default function Image({ priority, loading, ...props }: Props) {
  return <img {...props} loading={loading ?? (priority ? 'eager' : 'lazy')} decoding="async" />;
}
