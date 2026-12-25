import React, { useEffect, useRef } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import ServicePhoto from './ServicePhoto';
import { onScrollFrame } from './onScrollFrame';

interface Floor {
  title: string;
  items: string[];
  note?: string;
  alt: string;
}

interface FloorPairProps {
  id: string;
  title: string;
  text: string;
  included: Floor;
  excluded: Floor;
}

// What is in the price and what you still choose, as two floors seen from above: bare concrete with the
// tools on it, and the tiled floor with the things you pick yourself. While you scroll, the finished floor
// slides over the bare one. Without scripts or with less motion both simply lie there.
export default function FloorPair({ id, title, text, included, excluded }: FloorPairProps) {
  const { t } = useLanguage();
  const place = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const floor = place.current;
    if (!floor || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const stop = onScrollFrame(() => {
      const { top, bottom } = floor.getBoundingClientRect(), height = window.innerHeight;
      if (top > height * 1.2 || bottom < -height * 0.2) return;
      const left = 1 - Math.min(1, Math.max(0, (height * 0.84 - top) / (height * 0.54)));
      floor.style.setProperty('--off', (left ** 1.6).toFixed(4));
    });
    return () => {
      stop();
      floor.style.removeProperty('--off');
    };
  }, []);

  const words = ({ title: name, items, note }: Floor) => (
    <div className="wn-text">
      <h3>{name}</h3>
      <ul>{items.map((item) => <li key={item}>{item}</li>)}</ul>
      {note && <p>{note}</p>}
    </div>
  );

  return (
    <section id={id} className="wn st-lit" data-light="right" aria-labelledby={`${id}-heading`}>
      <span className="st-lit-layer" aria-hidden="true" />
      <div className="st-wrap wn-head">
        <h2 id={`${id}-heading`} className="st-h2">{title}</h2>
        <p className="st-text">{text}</p>
      </div>
      <div className="wn-floors">
        <div className="wn-bare">
          <picture>
            <source media="(min-width: 768px)" type="image/avif" srcSet="/media/diensten/kosten-vloer-1500.avif 1500w, /media/diensten/kosten-vloer-2560.avif 2560w" sizes="100vw" />
            <source media="(min-width: 768px)" srcSet="/media/diensten/kosten-vloer.webp" />
            <source type="image/avif" srcSet="/media/diensten/kosten-werk-680.avif 680w, /media/diensten/kosten-werk-1200.avif 1200w" sizes="100vw" />
            <img src="/media/diensten/kosten-werk.webp" alt={included.alt} width={1200} height={900} loading="lazy" decoding="async" />
          </picture>
          <p className="wn-note">{t('halfRoom.caption')}</p>
        </div>
        {words(included)}
        <div ref={place} className="wn-tiles">
          <div className="wn-slab">
            <ServicePhoto name="kosten-keuze" ratio={4 / 3} sizes="(min-width: 768px) 56vw, 100vw" alt={excluded.alt} />
            <p className="wn-note">{t('halfRoom.caption')}</p>
          </div>
        </div>
        {words(excluded)}
      </div>
    </section>
  );
}
