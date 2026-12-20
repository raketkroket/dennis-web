import { useRef, useState } from 'react';
import { useLanguage } from '../../i18n/useLanguage';
import { useStickyProgress } from './useStickyProgress';

// The floor plan of a bathroom draws itself through the four steps of the work, then the drawing
// becomes the finished room. Scrolling back takes the room away and undraws the plan.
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
