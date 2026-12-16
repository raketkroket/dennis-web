import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
// Rendered in Blender: an orthographic cutaway of a 3.0 × 2.4 m bathroom, once finished and once as a bare shell.
import finished from '../../assets/bathroom-model-finished.png?w=720;1100;1500;2000&format=webp&as=picture';
import shell from '../../assets/bathroom-model-white.png?w=720;1100;1500;2000&format=webp&as=picture';
import drawing from '../../assets/build/stage-0.png?w=800;1200;1600&format=webp&as=picture';
import { useStudy } from './useStudy';

const sizes = '(min-width: 1024px) 54vw, 100vw';

// The way into the price calculator: a drawing you can wipe from shell to finished room.
export default function HomeCalculator() {
  const { t } = useLanguage();
  const [split, setSplit] = useState(42);
  const steps = t('studio.calcSteps').split('|');
  // Study E: the line drawing under the finished room, design against result.
  const drawn = useStudy() === 'e';
  const under = drawn ? drawing : shell;
  const bare = drawn ? t('studio.drawDesign') : t('studio.calcBare');

  return (
    <section className="st-sec" aria-labelledby="st-calc-title">
      <div className="st-wrap st-grid items-center gap-y-12">
        <div className="col-span-12 lg:col-span-4">
          <p className="st-label">{t('studio.calcLabel')}</p>
          <h2 id="st-calc-title" className="st-h2 mt-6">{t('studio.calcTitle')}</h2>
          <p className="st-text mt-6 max-w-[26rem]">{t('studio.calcText')}</p>
          <ol className="st-calc-steps mt-10 max-w-[26rem]">
            {steps.map((step) => <li key={step}>{step}</li>)}
          </ol>
          <Link to="/configurator" className="st-btn mt-10">{t('studio.calcCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
        </div>

        <figure className="st-calc-figure col-span-12 lg:col-span-8 lg:col-start-5 xl:col-span-7 xl:col-start-6">
          <div className="st-compare" style={{ '--split': `${split}%` } as React.CSSProperties}>
            <img src={under.img.src} srcSet={Object.values(under.sources)[0]} sizes={sizes} alt="" width={2000} height={1500} loading="lazy" decoding="async" />
            <img className="st-compare-top" src={finished.img.src} srcSet={Object.values(finished.sources)[0]} sizes={sizes} alt={t('studio.calcModelAlt')} width={2000} height={1500} loading="lazy" decoding="async" />
            <input type="range" min={0} max={100} value={split} onChange={(event) => setSplit(Number(event.target.value))} aria-label={drawn ? t('studio.drawCompare') : t('studio.calcCompare')} aria-valuetext={`${bare} ${split}%`} />
            <span className="st-compare-line" aria-hidden="true" />
          </div>
          <figcaption className="st-compare-tags st-small">
            <span>{bare}</span>
            <span className="st-compare-cap hidden sm:inline">{t('studio.calcCaption')}</span>
            <span>{drawn ? t('studio.drawBuilt') : t('studio.calcFinished')}</span>
          </figcaption>
          {drawn && (
            <dl className="st-titleblock">
              <div><dt>{t('studio.drawRoom')}</dt><dd>{t('studio.drawRoomValue')}</dd></div>
              <div><dt>{t('studio.drawSize')}</dt><dd>{t('studio.drawSizeValue')}</dd></div>
              <div><dt>{t('studio.drawKind')}</dt><dd>{t('studio.drawKindValue')}</dd></div>
            </dl>
          )}
        </figure>
      </div>
    </section>
  );
}
