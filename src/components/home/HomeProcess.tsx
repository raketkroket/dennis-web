import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
// One bathroom, rendered in Blender from the same camera at each stage of the work.
import drawing from '../../assets/build/stage-0.png?w=800;1200;1600&format=webp&as=picture';
import shell from '../../assets/build/stage-1.png?w=800;1200;1600&format=webp&as=picture';
import pipes from '../../assets/build/stage-2.png?w=800;1200;1600&format=webp&as=picture';
import tiled from '../../assets/build/stage-3.png?w=800;1200;1600&format=webp&as=picture';
import fitted from '../../assets/build/stage-4.png?w=800;1200;1600&format=webp&as=picture';
import finished from '../../assets/build/stage-5.png?w=800;1200;1600&format=webp&as=picture';

const frames = [drawing, shell, pipes, tiled, fitted, finished];
const last = frames.length - 1;
const sizes = '(min-width: 1024px) 60vw, 100vw';

// The room builds itself as you slide along a carpenter's folding rule: between two stages
// the next one fades in by how far along you are.
export default function HomeProcess() {
  const { t } = useLanguage();
  const names = t('studio.processStages').split('|');
  const stages = frames.map((_, index) => names[index] ?? '');
  const texts = t('studio.processTexts').split('|');
  const [value, setValue] = useState(0);
  const [touched, setTouched] = useState(false);
  const frame = useRef(0);
  const valueRef = useRef(0);
  const section = useRef<HTMLElement>(null);
  const current = Math.round(value);
  valueRef.current = value;

  useEffect(() => () => cancelAnimationFrame(frame.current), []);

  // A click on a stage name glides there; reduced motion jumps.
  const glide = (target: number, duration = 420 + Math.abs(target - valueRef.current) * 90) => {
    cancelAnimationFrame(frame.current);
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) { setValue(target); return; }
    const from = valueRef.current;
    const start = performance.now();
    const step = (now: number) => {
      const p = Math.min(1, (now - start) / duration);
      const eased = 1 - Math.pow(1 - p, 3);
      setValue(from + (target - from) * eased);
      if (p < 1) frame.current = requestAnimationFrame(step);
    };
    frame.current = requestAnimationFrame(step);
  };

  // The first time the rule comes into view, it moves on by itself from the drawing to the bare
  // shell, so it is clear the room changes along the rule.
  useEffect(() => {
    const node = section.current;
    if (!node || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    let timer = 0;
    const observer = new IntersectionObserver(([entry]) => {
      if (!entry.isIntersecting) return;
      observer.disconnect();
      timer = window.setTimeout(() => { if (valueRef.current === 0) glide(1, 1500); }, 500);
    }, { threshold: 0.55 });
    observer.observe(node);
    return () => { observer.disconnect(); window.clearTimeout(timer); };
  }, []);

  const onKeyDown = (event: React.KeyboardEvent<HTMLInputElement>) => {
    const keys: Record<string, number> = {
      ArrowRight: Math.min(last, Math.floor(value + 0.001) + 1), ArrowUp: Math.min(last, Math.floor(value + 0.001) + 1),
      ArrowLeft: Math.max(0, Math.ceil(value - 0.001) - 1), ArrowDown: Math.max(0, Math.ceil(value - 0.001) - 1),
      Home: 0, End: last,
    };
    if (!(event.key in keys)) return;
    event.preventDefault();
    setTouched(true);
    glide(keys[event.key]);
  };

  const opacity = (index: number) => {
    if (index <= Math.floor(value)) return 1;
    if (index === Math.floor(value) + 1) return value - Math.floor(value);
    return 0;
  };

  return (
    <section ref={section} className="st-sec st-process" aria-labelledby="st-process-title">
      <div className="st-wrap st-grid items-end gap-y-10">
        <div className="col-span-12 lg:col-span-4 lg:pb-[clamp(24px,4vw,64px)]">
          <p className="st-label">{t('studio.processLabel')}</p>
          <h2 id="st-process-title" className="st-h2 mt-6 max-w-[12em]">{t('studio.processTitle')}</h2>
          <p className="st-text mt-6 max-w-[24rem]">{t('studio.processText')}</p>
          <div className="st-process-now mt-10 hidden lg:block" aria-live="polite">
            <p className="st-small st-nums">{String(current + 1).padStart(2, '0')} / {String(frames.length).padStart(2, '0')}</p>
            <p className="st-serif mt-2 text-[2rem] leading-tight">{stages[current]}</p>
            <p className="st-text mt-3 max-w-[24rem]">{texts[current]}</p>
          </div>
        </div>

        <figure className="col-span-12 lg:col-span-8">
          <div className="st-process-stage">
            {frames.map((image, index) => (
              <img
                key={index}
                src={image.img.src}
                srcSet={Object.values(image.sources)[0]}
                sizes={sizes}
                alt={index === current ? [t('studio.processRule'), stages[index]].filter(Boolean).join(': ') : ''}
                aria-hidden={index === current ? undefined : true}
                width={1600}
                height={1200}
                loading="lazy"
                decoding="async"
                style={{ opacity: opacity(index) }}
              />
            ))}
          </div>

          <div className="st-rule">
            <div className="st-rule-track" aria-hidden="true">
              <span className="st-rule-fill" style={{ width: `${(value / last) * 100}%` }} />
              <span className="st-rule-hand" style={{ left: `${(value / last) * 100}%` }} />
            </div>
            <span className="st-rule-grip" data-touched={touched} style={{ left: `${(value / last) * 100}%` }} aria-hidden="true">
              <span>‹</span>{t('studio.processDrag')}<span>›</span>
            </span>
            <input
              type="range"
              min={0}
              max={last}
              step={0.01}
              value={value}
              onChange={(event) => { cancelAnimationFrame(frame.current); setTouched(true); setValue(Number(event.target.value)); }}
              onPointerUp={() => glide(current)}
              onKeyDown={onKeyDown}
              aria-label={t('studio.processRule')}
              aria-valuetext={stages[current] || undefined}
            />
            <ol className="st-rule-stops">
              {stages.map((stage, index) => (
                <li key={index} style={{ left: `${(index / last) * 100}%` }}>
                  <button type="button" onClick={() => { setTouched(true); glide(index); }} data-on={index === current} tabIndex={-1}>
                    <span className="st-nums">{index + 1}</span>
                    <span className="st-rule-name">{stage}</span>
                  </button>
                </li>
              ))}
            </ol>
          </div>

          <div className="st-process-now mt-8 lg:hidden" aria-live="polite">
            <p className="st-serif text-[1.6rem] leading-tight">{stages[current]}</p>
            <p className="st-text mt-2">{texts[current]}</p>
          </div>
          <figcaption className="st-small mt-6">{t('studio.processCaption')}</figcaption>
        </figure>

        {/* The way into the price calculator, for the room you just saw being built. */}
        <div className="st-process-cta col-span-12">
          <div>
            <h3 className="st-serif text-[clamp(1.6rem,2.4vw,2.2rem)] leading-tight">{t('studio.calcTitle')}</h3>
            <p className="st-text mt-2 max-w-[30rem]">{t('studio.calcText')}</p>
          </div>
          <Link to="/configurator" className="st-btn">{t('studio.calcCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </section>
  );
}
