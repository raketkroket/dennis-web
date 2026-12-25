import React from 'react';
import HalfRoom from '../components/half/HalfRoom';
import { toilet as room } from '../components/half/toilet';
import DetailWall from '../components/service/DetailWall';
import ServicePage from '../components/service/ServicePage';
import ServicePhoto from '../components/service/ServicePhoto';
import WorkGrid from '../components/service/WorkGrid';
import { useLanguage } from '../i18n/useLanguage';
import { fill, inSentence } from '../i18n/format';
import { formatEuro } from '../lib/calculator';

const pictures = ['wc-fontein', 'wc-reservoir', 'wc-toilet', 'wc-plafond'];
/** What each part costs, in euros: from and up to. */
const prices = [[300, 500], [400, 900], [700, 1000], [250, 450], [900, 1500], [250, 450], [150, 300]], total = [3800, 5200];
/** The luxury version: the basic job, and what each choice adds. */
const luxury = [4250, 1250, 350, 450, 350], luxuryTotal = [5500, 6500];

// The toilet page: a half-finished toilet that finishes itself while you scroll, what the job covers with
// close-ups of the work, the prices on one sheet of paper, help with choosing, and finished toilets.
export default function WCRenovatie() {
  const { t, language } = useLanguage();
  const list = (key: string) => t(`wcPage.${key}`).split('|');
  const [see, seeDescriptions, seeAlts] = ['see', 'seeDescriptions', 'seeAlts'].map(list);
  const euro = (value: number) => formatEuro(value, language);
  const range = ([from, to]: number[]) => fill(t('wcPage.priceRange'), { from: euro(from), to: euro(to) });

  return (
    <ServicePage service="wc">
      <HalfRoom
        room={room}
        title={t('wcPage.title')}
        lead={t('halfRoom.lead')}
        scroll={t('wcPage.scroll')}
        closing={t('wcPage.closing')}
        consultation={t('wcPage.consultation')}
        service="wc"
        alt={t('wcPage.roomAlt')}
      />

      <section aria-labelledby="wc-features-heading">
        <div className="st-wrap sv-intro sv-intro-grid">
          <h2 id="wc-features-heading" className="st-h2">{t('wcPage.featuresTitle')}</h2>
          <div>
            <p className="sv-lead">{t('wcPage.description')}</p>
            <p className="sv-lead">{t('wcPage.featuresDescription')}</p>
            <ul className="sv-all">{list('features').map((feature, index) => <li key={feature}>{index ? inSentence(feature) : feature}</li>)}</ul>
          </div>
        </div>
        <DetailWall details={pictures.map((picture, index) => ({ picture, alt: seeAlts[index] ?? '', title: see[index] ?? '', text: seeDescriptions[index] ?? '' }))} note={t('wcPage.seeNote')} />
      </section>

      <section className="ps st-lit" data-light="right" aria-labelledby="wc-luxe-heading">
        <span className="st-lit-layer" aria-hidden="true" />
        <div className="st-wrap">
          <div className="ps-sheet" data-rows>
            <div className="ps-part">
              <div>
                <h2 id="wc-luxe-heading">{t('wcPage.pricingTitle')}</h2>
                <p>{t('wcPage.pricingDescription')}</p>
              </div>
              <dl className="ps-rows">
                {list('pricing').map((label, index) => <div key={label}><dt>{label}</dt><dd>{prices[index] && range(prices[index])}</dd></div>)}
              </dl>
              <dl className="ps-sum"><dt>{t('wcPage.pricingTotalLabel')}</dt><dd>{range(total)}</dd></dl>
              <p>{t('wcPage.pricingTotalDescription')}</p>
            </div>
            <div className="ps-part">
              <h3>{t('wcPage.adviceEyebrow')}</h3>
              <dl className="ps-rows">
                {list('advice').map((label, index) => <div key={label}><dt>{label}</dt><dd>{luxury[index] !== undefined && `${index ? '+ ' : ''}${euro(luxury[index])}`}</dd></div>)}
              </dl>
              <dl className="ps-sum"><dt>{t('wcPage.adviceTitle')}</dt><dd>{range(luxuryTotal)}</dd></dl>
            </div>
          </div>
        </div>
      </section>

      <section className="sv-samples" aria-labelledby="wc-begeleiding-heading">
        <div className="st-wrap sv-samples-text">
          <h2 id="wc-begeleiding-heading" className="st-h2">{t('wcPage.guidanceTitle')}</h2>
          <p className="st-text">{t('wcPage.guidanceFirst')}</p>
          <p className="st-text">{t('wcPage.guidanceSecond')}</p>
          <p className="st-text">{t('wcPage.guidanceConclusion')}</p>
        </div>
        <div className="sv-samples-view"><ServicePhoto name="wc-staal" kind="wide" ratio={16 / 9} sizes="(min-width: 900px) 100vw, 185vw" alt={t('wcPage.samplesAlt')} /></div>
      </section>

      <WorkGrid category="toilet" title={t('wcPage.projectsTitle')} id="wc-projecten" />
    </ServicePage>
  );
}
