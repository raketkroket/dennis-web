import React from 'react';

/** The pictures in public/media/diensten: the widths they are kept in and their shape. */
const widths = { detail: [680, 1200], wide: [1500, 2560] } as const;

interface ServicePhotoProps {
  name: string;
  kind?: keyof typeof widths;
  /** Width over height. */
  ratio: number;
  sizes: string;
  alt: string;
}

/** One of the pictures made for the service pages, in the size this screen needs. */
export default function ServicePhoto({ name, kind = 'detail', ratio, sizes, alt }: ServicePhotoProps) {
  const [, width] = widths[kind];
  return (
    <picture>
      <source type="image/avif" srcSet={widths[kind].map((each) => `/media/diensten/${name}-${each}.avif ${each}w`).join(', ')} sizes={sizes} />
      <img src={`/media/diensten/${name}.webp`} alt={alt} width={width} height={Math.round(width / ratio)} loading="lazy" decoding="async" />
    </picture>
  );
}
