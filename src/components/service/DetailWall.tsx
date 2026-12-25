import React, { useEffect, useRef, useState } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import ServicePhoto from './ServicePhoto';

export interface Detail {
  picture: string;
  alt: string;
  title: string;
  text: string;
}

interface DetailWallProps {
  details: Detail[];
  /** Width over height of the pictures. */
  ratio?: number;
  /** Says that these are impressions, not photos of finished jobs. */
  note: string;
}

// Close-ups of the work in one row. On a computer the one under the mouse opens a little further; on a
// phone you swipe along them. The texts always show.
export default function DetailWall({ details, ratio = 0.8, note }: DetailWallProps) {
  const { t } = useLanguage();
  const row = useRef<HTMLUListElement>(null);
  /** Where the row is wider than the screen, the arrow keys move along it too. */
  const [slides, setSlides] = useState(false);
  useEffect(() => {
    const element = row.current!;
    const sized = new ResizeObserver(() => setSlides(element.scrollWidth > element.clientWidth + 1 && getComputedStyle(element).overflowX === 'auto'));
    sized.observe(element);
    return () => sized.disconnect();
  }, []);

  return (
    <div className="dw" style={{ '--count': details.length, '--ratio': ratio } as React.CSSProperties}>
      <ul ref={row} className="dw-row" aria-label={t('halfRoom.details')} tabIndex={slides ? 0 : undefined}>
        {details.map(({ picture, alt, title, text }) => (
          <li key={picture}>
            <div className="dw-view"><ServicePhoto name={picture} ratio={ratio} sizes={`(min-width: 1024px) ${Math.round(150 / details.length)}vw, (min-width: 640px) 44vw, 78vw`} alt={alt} /></div>
            <div className="dw-text">
              <h3>{title}</h3>
              <p>{text}</p>
            </div>
          </li>
        ))}
      </ul>
      <p className="st-wrap dw-note">{note}</p>
    </div>
  );
}
