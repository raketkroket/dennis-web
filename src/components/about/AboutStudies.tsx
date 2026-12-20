import React, { useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { useStickyProgress } from './useStickyProgress';
import { jumpTo } from '../../lib/smoothScroll';
import sample1 from '../../assets/about/monster-1.webp';
import sample2 from '../../assets/about/monster-2.webp';
import sample3 from '../../assets/about/monster-3.webp';
import sample4 from '../../assets/about/monster-4.webp';

// Two studies for the body of the about page, shown with ?study=a or b. Temporary: once one
// is chosen it replaces the story section and the other goes.

type Value = { title: string; text: string };
type PromiseInfo = { label: string; title: string; promises: string[]; cta: string };

const samples = [sample1, sample2, sample3, sample4];
// where each sample comes to rest on the table, and its slight turn
const rest = [
  { x: '-24%', y: '-17%', r: '-2.5deg' },
  { x: '21%', y: '-12%', r: '2deg' },
  { x: '-15%', y: '18%', r: '-1.2deg' },
  { x: '23%', y: '15%', r: '1.5deg' },
];

// Study A: square samples cut from finished bathrooms land one by one on a beige table, each
// beside the value it stands for. Scrolling back lifts them off again.
export function MaterialStack({ why, values, promise }: { why: { label: string; title: string }; values: Value[]; promise: PromiseInfo }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const captions = t('studio.materialCaptions').split('|');
  const total = values.length + 1;
  const [step, setStep] = useState(0);
  useStickyProgress(ref, (progress) => {
    const next = Math.min(total - 1, Math.floor(progress * total * 0.999));
    setStep((current) => (current === next ? current : next));
  });
  const on = (index: number) => (step === index || undefined);
  // The button sits in the last step, which stays hidden until you scroll there. When Tab
  // lands on it first, jump to the place in the scroll where that step is showing.
  const showFocusedStep = (event: React.FocusEvent<HTMLDivElement>) => {
    const section = ref.current;
    const stepElement = (event.target as HTMLElement).closest('.ab-mat-step');
    if (!section || !stepElement || section.dataset.still !== undefined) return;
    const index = Array.prototype.indexOf.call(event.currentTarget.children, stepElement);
    if (index < 0 || index === step) return;
    // a frame later, so the browser's own scroll to the focused element cannot undo it
    requestAnimationFrame(() => {
      const span = section.offsetHeight - window.innerHeight;
      jumpTo(section.getBoundingClientRect().top + window.scrollY + (span * (index + 0.5)) / total);
    });
  };
  return (
    <section ref={ref} className="ab-mat" aria-labelledby="waarom-heading" style={{ '--n': total } as React.CSSProperties}>
      <div className="ab-mat-stage">
        <div className="st-wrap st-grid ab-mat-grid">
          <div className="ab-mat-copy col-span-12 md:col-span-5">
            <p className="st-label">{why.label}</p>
            <h2 id="waarom-heading" className="ab-mat-heading st-serif">{why.title}</h2>
            <div className="ab-mat-steps" onFocus={showFocusedStep}>
              {values.map((value, index) => (
                <div key={value.title} className="ab-mat-step" data-on={on(index)}>
                  <p className="ab-mat-caption"><span className="st-nums">{String(index + 1).padStart(2, '0')}</span>{captions[index]}</p>
                  <h3 className="ab-mat-title st-serif">{value.title}</h3>
                  <p className="st-text ab-mat-text">{value.text}</p>
                </div>
              ))}
              <div className="ab-mat-step" data-on={on(total - 1)}>
                <p className="ab-mat-caption"><span className="st-nums">{String(total).padStart(2, '0')}</span>{captions[total - 1]}</p>
                <h3 className="ab-mat-title st-serif">{promise.title}</h3>
                <ul className="ab-mat-promises">
                  {promise.promises.map((item) => <li key={item}>{item}</li>)}
                </ul>
                <Link to="/contact" className="st-btn ab-mat-cta">{promise.cta} <span className="st-arrow" aria-hidden="true">↗</span></Link>
              </div>
            </div>
          </div>
          <div className="ab-mat-table col-span-12 md:col-start-7 md:col-span-6" role="img" aria-label={t('studio.materialAria')}>
            {samples.map((src, index) => (
              <figure
                key={src}
                className="ab-mat-sample"
                style={{ '--i': index, '--x': rest[index].x, '--y': rest[index].y, '--r': rest[index].r } as React.CSSProperties}
              >
                <img src={src} alt="" decoding="async" loading="lazy" />
                <figcaption>{captions[index]}</figcaption>
              </figure>
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// Study B: the floor plan of a bathroom draws itself through the four steps of the work, then
// the drawing becomes the finished room. Scrolling back takes the room away and undraws the plan.
export function PlanDrawing() {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const steps = t('site.processSteps').split('|');
  const texts = t('site.processDescriptions').split('|');
  const labels = t('studio.planLabels').split('|');
  const [step, setStep] = useState(0);
  useStickyProgress(ref, (progress) => {
    const next = Math.min(steps.length - 1, Math.floor(progress * steps.length * 0.999));
    setStep((current) => (current === next ? current : next));
  });
  return (
    <section ref={ref} className="ab-plan" aria-labelledby="plan-heading">
      <div className="ab-plan-stage">
        <div className="st-wrap st-grid ab-plan-grid">
          <div className="ab-plan-copy col-span-12 md:col-span-4">
            <p className="st-label">{t('site.processLabel')}</p>
            <h2 id="plan-heading" className="ab-plan-heading st-serif">{t('site.processTitle')}</h2>
            <ol className="ab-plan-steps">
              {steps.map((name, index) => (
                <li key={name} data-on={step === index || undefined} data-done={step > index || undefined}>
                  <span className="st-nums">{String(index + 1).padStart(2, '0')}</span>
                  <div>
                    <h3 className="st-serif">{name}</h3>
                    <p className="st-small">{texts[index]}</p>
                  </div>
                </li>
              ))}
            </ol>
          </div>
          <figure className="ab-plan-figure col-span-12 md:col-start-6 md:col-span-7" role="img" aria-label={t('studio.planAria')}>
            <img className="ab-plan-photo" src="/media/over-ons/verhaal.jpg" alt="" decoding="async" loading="lazy" />
            <svg className="ab-plan-svg" viewBox="0 0 400 300" aria-hidden="true">
              <defs>
                <pattern id="ab-tiles" width="30" height="30" patternUnits="userSpaceOnUse">
                  <path d="M30 0H0V30" fill="none" />
                </pattern>
              </defs>
              <rect className="ab-plan-tiles" x="23" y="23" width="354" height="254" fill="url(#ab-tiles)" />
              <path className="ab-plan-wall" pathLength={1} d="M60 280H20V20H380V280H140" />
              <path className="ab-plan-door" pathLength={1} d="M140 280A80 80 0 0 0 60 200" />
              <g className="ab-plan-fixtures">
                <rect x="70" y="23" width="50" height="14" />
                <ellipse cx="95" cy="58" rx="17" ry="23" />
                <rect x="150" y="23" width="90" height="40" />
                <ellipse cx="195" cy="43" rx="25" ry="11" />
                <path d="M270 20V172" className="ab-plan-glass" />
                <circle cx="325" cy="62" r="11" />
                <path d="M290 170H368" />
                <rect x="368" y="92" width="9" height="40" />
                <text x="95" y="104">{labels[0]}</text>
                <text x="195" y="88">{labels[1]}</text>
                <text x="324" y="112">{labels[2]}</text>
              </g>
            </svg>
          </figure>
        </div>
      </div>
    </section>
  );
}
