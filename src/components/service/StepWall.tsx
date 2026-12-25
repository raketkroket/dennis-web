import React, { useEffect, useRef } from 'react';

interface StepWallProps {
  id: string;
  title: string;
  text: string;
  steps: { title: string; text: string }[];
}

const clamp = (value: number) => Math.min(1, Math.max(0, value));

// The steps of a job as large tiles on a plastered wall. While you scroll, adhesive goes on and the next
// tile is pressed on, text and all. Without scripts, on paper and for visitors who ask for less motion
// the wall is simply finished.
export default function StepWall({ id, title, text, steps }: StepWallProps) {
  const wall = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const list = wall.current;
    if (!list || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const cells = [...list.children] as HTMLElement[];
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight, columns = getComputedStyle(list).gridTemplateColumns.split(' ').length;
      const all = list.getBoundingClientRect();
      if (all.top > height * 1.2 || all.bottom < -height * 0.2) return;
      cells.forEach((cell, index) => {
        // The place of the cell itself, which stays put; only the tile in it moves.
        const top = cell.getBoundingClientRect().top / height + (index % columns) * 0.075;
        const work = clamp((0.98 - top) / 0.42), tile = clamp((work - 0.3) / 0.7), left = (1 - tile) ** 3;
        cell.style.setProperty('--coat', String(clamp(work / 0.34)));
        cell.style.setProperty('--off', left.toFixed(4));
        cell.style.setProperty('--seen', String(clamp(tile / 0.16)));
      });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    list.dataset.live = '';
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
      delete list.dataset.live;
      cells.forEach((cell) => cell.removeAttribute('style'));
    };
  }, []);

  return (
    <section className="sw st-lit" data-light="right" aria-labelledby={`${id}-heading`}>
      <span className="st-lit-layer" aria-hidden="true" />
      <div className="st-wrap sw-head">
        <h2 id={`${id}-heading`} className="st-h2">{title}</h2>
        <p className="st-text">{text}</p>
      </div>
      <ol ref={wall} className="sw-wall">
        {steps.map((step, index) => (
          <li key={step.title}>
            <div className="sw-tile">
              <span className="sw-count" aria-hidden="true">{index + 1}</span>
              <h3>{step.title}</h3>
              <p>{step.text}</p>
            </div>
          </li>
        ))}
      </ol>
    </section>
  );
}
