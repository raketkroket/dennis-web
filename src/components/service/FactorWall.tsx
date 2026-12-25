import React, { useEffect, useRef } from 'react';

interface FactorWallProps {
  id: string;
  title: string;
  text: string;
  factors: { title: string; text: string }[];
  /** The wall in six stages: what each is called, and all of it in words. */
  stages: string[];
  alt: string;
}

/** Where each stage ends, as a share of the picture's width. */
const ends = [0.1713, 0.3147, 0.486, 0.6574, 0.8287, 1];
const clamp = (value: number) => Math.min(1, Math.max(0, value));

// What decides the price, beside a window onto one bathroom wall in six stages. While you read, the wall
// slides past from the old tiles to the finished bathroom. Without scripts or with less motion the whole
// wall shows at once.
export default function FactorWall({ id, title, text, factors, stages, alt }: FactorWallProps) {
  const view = useRef<HTMLDivElement>(null);
  const list = useRef<HTMLOListElement>(null);

  useEffect(() => {
    const frame = view.current, items = list.current;
    if (!frame || !items || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const beside = window.matchMedia('(min-width: 1024px)'), names = [...frame.querySelectorAll<HTMLElement>('[data-stage]')];
    let request = 0;
    const update = () => {
      request = 0;
      const height = window.innerHeight, box = (beside.matches ? items : frame).getBoundingClientRect();
      if (box.top > height * 1.1 || box.bottom < -height * 0.1) return;
      const p = beside.matches ? clamp((height * 0.62 - box.top) / (box.height - height * 0.18)) : clamp((height * 0.84 - box.top) / (height * 0.72));
      frame.style.setProperty('--p', p.toFixed(4));
      const wide = frame.clientWidth / (frame.querySelector('img')?.clientWidth || 1), middle = p * (1 - wide) + wide / 2;
      const stage = p > 0.985 ? ends.length - 1 : p < 0.015 ? 0 : ends.findIndex((end) => middle < end);
      names.forEach((name, index) => { name.dataset.stage = index === stage ? 'now' : ''; });
    };
    const onScroll = () => { if (!request) request = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(request);
    };
  }, []);

  return (
    <section id={id} className="fw" aria-labelledby={`${id}-heading`}>
      <div className="st-wrap fw-grid">
        <div className="fw-side">
          <h2 id={`${id}-heading`} className="st-h2">{title}</h2>
          <p className="st-text">{text}</p>
          <div ref={view} className="fw-view">
            <div className="fw-window">
              <picture>
                <source type="image/avif" srcSet="/media/diensten/wand-1500.avif 1500w, /media/diensten/wand-2560.avif 2560w" sizes="(min-width: 1024px) 1400px, 230vw" />
                <img src="/media/diensten/wand.webp" alt={alt} width={2560} height={1128} loading="lazy" decoding="async" />
              </picture>
            </div>
            <p className="fw-stages" aria-hidden="true">{stages.map((stage, index) => <span key={stage} data-stage={index ? '' : 'now'}>{stage}</span>)}</p>
          </div>
        </div>
        <ol ref={list} className="fw-list">
          {factors.map((factor) => (
            <li key={factor.title}>
              <h3>{factor.title}</h3>
              <p>{factor.text}</p>
            </li>
          ))}
        </ol>
      </div>
    </section>
  );
}
