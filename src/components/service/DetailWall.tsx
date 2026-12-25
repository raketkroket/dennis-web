import React from 'react';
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

// Close-ups of the work side by side without gaps, as one wall. On a computer the one under the mouse
// opens a little further; on a phone you swipe along the wall. The texts always show.
export default function DetailWall({ details, ratio = 0.8, note }: DetailWallProps) {
  return (
    <div className="dw" style={{ '--count': details.length, '--ratio': ratio } as React.CSSProperties}>
      <ul className="dw-row">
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
