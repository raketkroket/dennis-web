import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useSiteContent } from '../../content/SiteContentProvider';
import { useLanguage } from '../../i18n/useLanguage';
import { fill, useLocalized } from '../../i18n/format';
import { calculateEstimate, formatEuro, formatNumber, optionsForRoom, type CalculatorConfig } from '../../lib/calculator';
import { glideTo } from '../../lib/smoothScroll';
import { saveCalculatorDraft } from '../../types/quote';
import LongWords from './LongWords';
import RoomPlan from './RoomPlan';
import { roomSize } from './roomSize';

const smallest = 3, largest = 12, first = 6, quickAreas = [5, 6, 8, 10];
/** The visitor's bathroom, for when they come back from the calculator or another page. */
let kept: { area: number; chosen: string[] } = { area: first, chosen: [] };

function bathroomEstimate(config: CalculatorConfig, area: number, optionIds: string[] = []) {
  const result = calculateEstimate(config, { roomType: 'badkamer', length: area / 2, width: 2, optionIds });
  return result.ok ? result.estimate : null;
}

// The costs page opens with the answer itself: a bathroom from above that grows along a measuring rule,
// what you can add to it, and the price that goes with it. The prices are those of the calculator.
export default function PlanPrice() {
  const { t, language } = useLanguage();
  const pick = useLocalized();
  const { calculator } = useSiteContent();
  const total = useRef<HTMLParagraphElement>(null);
  const [area, setArea] = useState(kept.area);
  const [chosen, setChosen] = useState<string[]>(kept.chosen);
  useEffect(() => { kept = { area, chosen }; }, [area, chosen]);
  /** The size before a finger lands on the rule. When it turns out to scroll the page, the size goes back. */
  const before = useRef(area);
  const options = optionsForRoom(calculator, 'badkamer');
  const option = (id: string) => options.find((candidate) => candidate.id === id);
  const heating = option('vloerverwarming');
  const euro = (value: number) => formatEuro(value, language);
  const number = (value: number) => formatNumber(value, language);

  // Only extras of which the calculator has all parts.
  const extras = [
    { key: 'shower', ids: ['drain', 'inbouwkraan', 'niche'], label: t('costPage.optShower'), note: t('costPage.optShowerNote') },
    { key: 'heating', ids: ['vloerverwarming'], label: heating ? pick(heating.labelNl, heating.labelEn) : '', note: heating ? pick(heating.noteNl, heating.noteEn) : '' },
    { key: 'ceiling', ids: ['verlaagd_plafond', 'spotjes'], label: t('costPage.optCeiling'), note: t('costPage.optCeilingNote') },
  ].filter((extra) => extra.ids.every((id) => option(id)));
  const optionIds = extras.filter((extra) => chosen.includes(extra.key)).flatMap((extra) => extra.ids);
  const estimate = bathroomEstimate(calculator, area, optionIds);
  const areaAmount = estimate?.areaLines.reduce((sum, line) => sum + line.amount, 0) ?? 0;
  const extrasAmount = estimate?.options.reduce((sum, item) => sum + item.price, 0) ?? 0;
  const quick = quickAreas.map((value) => ({ value, total: bathroomEstimate(calculator, value)?.total })).filter((item) => item.total !== undefined);
  const size = roomSize(area), width = number(size.width), depth = number(size.depth);
  const toggle = (key: string) => setChosen((current) => (current.includes(key) ? current.filter((each) => each !== key) : [...current, key]));
  /** The calculator goes on with this bathroom. Untouched, it keeps what the visitor may have there already. */
  const takeAlong = () => {
    if (area !== first || chosen.length) saveCalculatorDraft({ step: 2, roomType: 'badkamer', length: number(area / 2), width: '2', optionIds });
  };
  /** One of the sizes below: the bare bathroom, so the price is the one on the button. */
  const show = (value: number, pressedByHand: boolean) => {
    setArea(value);
    setChosen([]);
    // The price has to be in view, below the menu. With the keyboard the button stays in view instead.
    const top = total.current!.getBoundingClientRect().top;
    if (pressedByHand && top < 90) glideTo(Math.max(0, window.scrollY + top - 90));
  };

  return (
    <section className="pp st-lit" aria-labelledby="kosten-heading">
      <span className="st-lit-layer" aria-hidden="true" />
      <div id="rekenvoorbeeld" className="st-wrap pp-board">
        <h1 id="kosten-heading" className="pp-title"><LongWords text={t('costPage.title')} /></h1>
        {estimate && <p ref={total} className="pp-total" aria-live="polite">{t('costPage.totalLabel')} <strong>{euro(estimate.total)}</strong></p>}

        <div className="pp-plan">
          <RoomPlan
            area={area}
            shower={chosen.includes('shower')}
            heating={chosen.includes('heating')}
            ceiling={chosen.includes('ceiling')}
            label={fill(t('costPage.planLabel'), { area: number(area), width, depth })}
            width={`${width} m`}
            depth={`${depth} m`}
          />
        </div>

        <div className="pp-rule">
          <div>
            <label htmlFor="kosten-oppervlakte">{t('costPage.areaLabel')}</label>
            <output htmlFor="kosten-oppervlakte" aria-live="off">{number(area)} m²</output>
          </div>
          <input id="kosten-oppervlakte" type="range" min={smallest} max={largest} step={0.5} value={area} onChange={(event) => setArea(Number(event.target.value))} onPointerDown={() => { before.current = area; }} onPointerCancel={() => setArea(before.current)} aria-valuetext={`${number(area)} m²`} />
          <p aria-hidden="true">{Array.from({ length: largest - smallest + 1 }, (_, index) => <span key={index} data-now={Math.floor(area) === smallest + index || undefined}>{smallest + index}</span>)}</p>
        </div>

        <div className="pp-add">
          <h2>{t('costPage.estimatorTitle')}</h2>
          <p>{t('costPage.estimatorIntro')}</p>
          {extras.length > 0 && (
            <fieldset className="pp-extras">
              <legend>{t('costPage.extrasLabel')}</legend>
              {extras.map((extra) => (
                <label key={extra.key}>
                  <input type="checkbox" checked={chosen.includes(extra.key)} onChange={() => toggle(extra.key)} />
                  <span>{extra.label}{extra.note && <small>{extra.note}</small>}</span>
                </label>
              ))}
            </fieldset>
          )}
        </div>

        {estimate && (
          <div className="pp-sum">
            <dl>
              <div><dt>{fill(t('costPage.lineBase'), { area: number(estimate.includedArea) })}</dt><dd>{euro(estimate.basePrice)}</dd></div>
              {areaAmount > 0 && <div><dt>{t('costPage.lineArea')}</dt><dd>+ {euro(areaAmount)}</dd></div>}
              {extrasAmount > 0 && <div><dt>{t('costPage.lineExtras')}</dt><dd>+ {euro(extrasAmount)}</dd></div>}
            </dl>
            <p>{t('costPage.totalNote')}</p>
            <div className="pp-actions">
              <Link to="/configurator" className="st-btn" onClick={takeAlong}>{t('costPage.exactCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
              <Link to="/contact" className="st-link">{t('localServicePage.quote')} <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        )}
      </div>

      {quick.length > 0 && (
        <div className="st-wrap pp-quick">
          <h2>{t('costPage.quickLabel')}</h2>
          <ul>
            {quick.map((item) => (
              <li key={item.value}>
                <button type="button" aria-pressed={area === item.value && chosen.length === 0} onClick={(event) => show(item.value, event.detail > 0)}>
                  {fill(t('costPage.exampleArea'), { area: number(item.value) })} <strong>{euro(item.total!)}</strong>
                </button>
              </li>
            ))}
          </ul>
        </div>
      )}
    </section>
  );
}
