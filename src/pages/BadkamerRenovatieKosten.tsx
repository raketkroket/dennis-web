import React from 'react';
import { Link } from 'react-router-dom';
import FactorWall from '../components/service/FactorWall';
import PlanPrice from '../components/service/PlanPrice';
import PriceList from '../components/service/PriceList';
import ServicePage from '../components/service/ServicePage';
import WorkGrid from '../components/service/WorkGrid';
import { useSiteContent } from '../content/SiteContentProvider';
import { useLanguage } from '../i18n/useLanguage';
import { fill } from '../i18n/format';
import { formatEuro, formatNumber } from '../lib/calculator';

// The costs page: it opens with a bathroom from above that you size and fit out yourself, with the price
// beside it. After that everything that decides the price, what is in it, all prices, and how an estimate
// becomes a fixed price.
export default function BadkamerRenovatieKosten() {
  const { t, language } = useLanguage();
  const { calculator } = useSiteContent();
  const bathroom = calculator.rooms.find((room) => room.roomType === 'badkamer' && room.isActive);

  const list = (key: string) => t(`costPage.${key}`).split('|');
  const area = bathroom ? formatNumber(bathroom.includedArea, language) : '';
  const [factorTexts, savingTexts, stepTexts] = ['factorTexts', 'savingTexts', 'stepTexts'].map(list);
  const sections = [
    { id: 'wat-bepaalt-de-prijs', label: t('costPage.factorsTitle') },
    { id: 'wel-en-niet', label: t('costPage.includedTitle') },
    { id: 'kosten-prijzen', label: t('costPage.tableTitle') },
    { id: 'besparen', label: t('costPage.savingTitle') },
    { id: 'vaste-prijs', label: t('costPage.stepsTitle') },
  ];

  return (
    <ServicePage service="badkamer">
      <PlanPrice />

      <section className="sv-guide" aria-label={t('costPage.heroAria')}>
        <div className="st-wrap sv-intro-grid">
          <nav aria-label={t('costPage.tocLabel')}>
            <p>{t('costPage.tocLabel')}</p>
            <ul>{sections.map((section) => <li key={section.id}><a href={`#${section.id}`}>{section.label}</a></li>)}</ul>
          </nav>
          {bathroom && <p className="sv-all">{fill(t('costPage.intro'), { price: formatEuro(bathroom.basePrice, language), area })}</p>}
        </div>
      </section>

      <FactorWall
        id="wat-bepaalt-de-prijs"
        title={t('costPage.factorsTitle')}
        text={t('costPage.factorsIntro')}
        factors={list('factorTitles').map((title, index) => ({ title, text: fill(factorTexts[index] ?? '', { area }) }))}
        stages={list('wallSteps')}
        alt={t('costPage.wallAlt')}
      />

      <section id="wel-en-niet" className="ps st-lit" data-light="right" aria-labelledby="kosten-inbegrepen-heading">
        <span className="st-lit-layer" aria-hidden="true" />
        <div className="st-wrap">
          <div className="ps-head">
            <h2 id="kosten-inbegrepen-heading" className="st-h2">{t('costPage.includedTitle')}</h2>
            <p className="st-text">{t('costPage.excludedIntro')}</p>
          </div>
          <div className="ps-sheet" style={{ '--cols': '.88fr 1.12fr' } as React.CSSProperties}>
            {(['included', 'excluded'] as const).map((key) => (
              <div key={key} className="ps-part">
                <h3>{t(`costPage.${key}Label`)}</h3>
                <ul className="ps-list">{list(key).map((item) => <li key={item}>{item}</li>)}</ul>
                {key === 'included' && <p>{t('costPage.excludedNote')}</p>}
              </div>
            ))}
          </div>
        </div>
      </section>

      <PriceList roomType="badkamer" id="kosten-prijzen" title={t('costPage.tableTitle')} />

      <section id="besparen" className="sv-three" aria-labelledby="kosten-besparen-heading">
        <div className="st-wrap">
          <h2 id="kosten-besparen-heading" className="st-h2">{t('costPage.savingTitle')}</h2>
          <ul>{list('savingTips').map((tip, index) => <li key={tip}><h3>{tip}</h3><p>{savingTexts[index]}</p></li>)}</ul>
        </div>
      </section>

      <section id="vaste-prijs" className="sv-four st-lit" aria-labelledby="kosten-stappen-heading">
        <span className="st-lit-layer" aria-hidden="true" />
        <div className="st-wrap">
          <h2 id="kosten-stappen-heading" className="st-h2">{t('costPage.stepsTitle')}</h2>
          <ol>{list('steps').map((step, index) => <li key={step}><span aria-hidden="true">{index + 1}</span><h3>{step}</h3><p>{stepTexts[index]}</p></li>)}</ol>
          <div className="sv-actions">
            <Link to="/configurator" className="st-btn">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
            <Link to="/contact" className="st-link">{t('localServicePage.quote')} <span aria-hidden="true">↗</span></Link>
            <Link to="/badkamerrenovatie" className="st-link">{t('costPage.bathroomLink')} <span aria-hidden="true">↗</span></Link>
          </div>
        </div>
      </section>

      <WorkGrid category="badkamer" title={t('costPage.projectsTitle')} id="kosten-projecten" limit={3} />
    </ServicePage>
  );
}
