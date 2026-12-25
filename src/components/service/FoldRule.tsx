import React, { useEffect, useRef } from 'react';
import { onScrollFrame } from './onScrollFrame';

interface FoldRuleProps {
  id: string;
  title: string;
  steps: { title: string; text: string }[];
  /** The buttons below the steps. */
  children: React.ReactNode;
}

/** How far each part lies folded back on the one before it, in degrees: not quite flat, like a rule in your hand. */
const folded = [0, 176, 184, 177];
const clamp = (value: number) => Math.min(1, Math.max(0, value));

// The way from an estimate to a fixed price, beside a wooden folding rule. While you scroll it opens part by
// part, one part per step. Without scripts, on paper and with less motion it lies there fully opened.
export default function FoldRule({ id, title, steps, children }: FoldRuleProps) {
  const rule = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const bar = rule.current;
    if (!bar || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const parts = [...bar.querySelectorAll<HTMLElement>('.fr-part')];
    const stop = onScrollFrame(() => {
      const box = bar.getBoundingClientRect(), height = window.innerHeight;
      if (box.top > height * 1.3 || box.bottom < -height * 0.3) return;
      let turned = 0;
      parts.forEach((part, index) => {
        // A part swings down while the place it goes to comes up the screen, and carries the rest along.
        const place = box.top + (index * box.height) / parts.length;
        const p = index ? clamp((height * 0.9 - place) / (height * 0.36)) : 1;
        const turn = (1 - p * p * (3 - 2 * p)) * (folded[index] ?? 180);
        turned += (turn * Math.PI) / 180;
        // The shadow keeps falling to the lower right, however far the part is turned, and further while it is in the air.
        const high = 1 + 2.2 * Math.sin(Math.PI * p), cos = Math.cos(turned), sin = Math.sin(turned);
        part.style.setProperty('--turn', `${turn.toFixed(2)}deg`);
        part.style.setProperty('--sx', `${((cos * 3 + sin * 5) * high).toFixed(1)}px`);
        part.style.setProperty('--sy', `${((cos * 5 - sin * 3) * high).toFixed(1)}px`);
      });
    });
    return () => {
      stop();
      parts.forEach((part) => part.removeAttribute('style'));
    };
  }, []);

  // Each part hangs from the end of the one before it.
  const part = (index: number): React.ReactNode => index < steps.length && (
    <div className="fr-part">
      <i />
      <b>{index + 1}</b>
      {part(index + 1)}
    </div>
  );

  return (
    <section id={id} className="fr st-lit" aria-labelledby={`${id}-heading`}>
      <span className="st-lit-layer" aria-hidden="true" />
      <div className="st-wrap fr-grid">
        <h2 id={`${id}-heading`} className="st-h2">{title}</h2>
        <div className="fr-steps" style={{ '--parts': steps.length } as React.CSSProperties}>
          <div ref={rule} className="fr-rule" aria-hidden="true">{part(0)}</div>
          <ol>
            {steps.map((step, index) => (
              <li key={index}>
                <h3>{step.title}</h3>
                <p>{step.text}</p>
              </li>
            ))}
          </ol>
        </div>
        <div className="sv-actions">{children}</div>
      </div>
    </section>
  );
}
