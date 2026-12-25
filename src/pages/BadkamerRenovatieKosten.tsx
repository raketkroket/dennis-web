import React from 'react';
import { Link } from 'react-router-dom';
import FactorWall from '../components/service/FactorWall';
import FloorPair from '../components/service/FloorPair';
import FoldRule from '../components/service/FoldRule';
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

      <FloorPair
        id="wel-en-niet"
        title={t('costPage.includedTitle')}
        text={t('costPage.excludedIntro')}
        included={{ title: t('costPage.includedLabel'), items: list('included'), note: t('costPage.excludedNote'), alt: t('costPage.workAlt') }}
        excluded={{ title: t('costPage.excludedLabel'), items: list('excluded'), alt: t('costPage.choiceAlt') }}
      />

      <PriceList roomType="badkamer" id="kosten-prijzen" title={t('costPage.tableTitle')} />

      <section id="besparen" className="sv-rows" aria-labelledby="kosten-besparen-heading">
        <div className="st-wrap">
          <h2 id="kosten-besparen-heading" className="st-h2">{t('costPage.savingTitle')}</h2>
          <ul>{list('savingTips').map((tip, index) => <li key={tip}><h3>{tip}</h3><p>{savingTexts[index]}</p></li>)}</ul>
        </div>
      </section>

      <FoldRule id="vaste-prijs" title={t('costPage.stepsTitle')} steps={list('steps').map((step, index) => ({ title: step, text: stepTexts[index] ?? '' }))}>
        <Link to="/configurator" className="st-btn">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
        <Link to="/contact" className="st-link">{t('localServicePage.quote')} <span aria-hidden="true">↗</span></Link>
        <Link to="/badkamerrenovatie" className="st-link">{t('costPage.bathroomLink')} <span aria-hidden="true">↗</span></Link>
      </FoldRule>

      <WorkGrid category="badkamer" title={t('costPage.projectsTitle')} id="kosten-projecten" limit={3} />
    </ServicePage>
  );
}
