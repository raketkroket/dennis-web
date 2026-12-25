import React from 'react';
import { Link } from 'react-router-dom';
import HalfRoom from '../components/half/HalfRoom';
import { bathroom as room } from '../components/half/bathroom';
import DetailWall from '../components/service/DetailWall';
import ServicePage from '../components/service/ServicePage';
import ServicePhoto from '../components/service/ServicePhoto';
import StepWall from '../components/service/StepWall';
import WorkGrid from '../components/service/WorkGrid';
import { useSiteContent } from '../content/SiteContentProvider';
import { useLanguage } from '../i18n/useLanguage';
import { fill, inSentence } from '../i18n/format';
import { formatEuro, formatNumber } from '../lib/calculator';

const pictures = ['bad-verstek', 'bad-nis', 'bad-kraan', 'bad-plafond', 'bad-drain'];

// The bathroom page: a half-finished bathroom that finishes itself while you scroll, what the job covers
// with close-ups of the work, finished bathrooms, the steps as tiles on a wall, and the price above the bath.
export default function Badkamerrenovatie() {
  const { t, language } = useLanguage();
  const { calculator } = useSiteContent();
  const bathroom = calculator.rooms.find((each) => each.roomType === 'badkamer' && each.isActive);

  const list = (key: string) => t(`bathroomPage.${key}`).split('|');
  const [see, seeDescriptions, seeAlts] = ['see', 'seeDescriptions', 'seeAlts'].map(list);
  const stepTexts = list('processDescriptions');
  const amount = bathroom && { price: formatEuro(bathroom.basePrice, language), area: formatNumber(bathroom.includedArea, language) };

  return (
    <ServicePage service="badkamer">
      <HalfRoom
        room={room}
        title={t('bathroomPage.title')}
        lead={t('halfRoom.lead')}
        scroll={t('bathroomPage.scroll')}
        closing={t('bathroomPage.closing')}
        consultation={t('bathroomPage.consultation')}
        service="badkamer"
        alt={t('bathroomPage.roomAlt')}
      />

      <section aria-labelledby="features-heading">
        <div className="st-wrap sv-intro sv-intro-grid">
          <h2 id="features-heading" className="st-h2">{list('featuresTitle').map((line, index) => <React.Fragment key={line}>{index > 0 && <br />}{line}</React.Fragment>)}</h2>
          <div>
            <p className="sv-lead">{t('bathroomPage.description')}</p>
            <p className="sv-lead">{t('bathroomPage.featuresDescription')}</p>
            <ul className="sv-all">{list('features').map((feature, index) => <li key={feature}>{index ? inSentence(feature) : feature}</li>)}</ul>
          </div>
        </div>
        <DetailWall details={pictures.map((picture, index) => ({ picture, alt: seeAlts[index] ?? '', title: see[index] ?? '', text: seeDescriptions[index] ?? '' }))} note={t('bathroomPage.seeNote')} />
      </section>

      <WorkGrid category="badkamer" title={t('bathroomPage.projectsTitle')} id="badkamer-projecten" />

      <section className="sv-notes" aria-label={t('bathroomPage.guidanceEyebrow')}>
        <div className="st-wrap">
          <div>
            <h2>{t('bathroomPage.remodelTitle')}</h2>
            <p>{t('bathroomPage.remodelText')}</p>
            <p>{t('bathroomPage.showerText')}</p>
          </div>
          <div>
            <h2>{t('bathroomPage.guidanceTitle')}</h2>
            <p>{t('bathroomPage.guidanceFirst')}</p>
            <p>{t('bathroomPage.guidanceSecond')} {t('bathroomPage.guidanceConclusion')}</p>
          </div>
        </div>
      </section>

      <StepWall id="werkwijze" title={t('bathroomPage.processTitle')} text={t('bathroomPage.processDuration')} steps={list('processSteps').map((title, index) => ({ title, text: stepTexts[index] ?? '' }))} />

      {amount && (
        <section className="sv-price" aria-labelledby="badkamer-kosten-heading">
          <div className="st-wrap sv-price-text">
            <div className="sv-price-top">
              <h2 id="badkamer-kosten-heading" className="st-h2">{t('bathroomPage.costTitle')}</h2>
              <p className="sv-figure">
                <span>{t('bathroomPage.costFrom')}</span>
                <strong>{amount.price}</strong>
                <span>{fill(t('bathroomPage.costNote'), { area: amount.area })}</span>
              </p>
            </div>
            <p className="st-text">{fill(t('bathroomPage.costText'), amount)}</p>
            <div className="sv-actions">
              <Link to="/configurator" className="st-btn">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
              <Link to="/badkamer-renovatie-kosten" className="st-link">{t('bathroomPage.costLink')} <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
          <div className="sv-price-view">
            <ServicePhoto name="bad-water" kind="wide" ratio={3061 / 1718} sizes="(min-width: 1100px) 100vw, 262vw" alt={t('bathroomPage.bathAlt')} />
            <p className="sv-caption">{t('halfRoom.caption')}</p>
          </div>
        </section>
      )}
    </ServicePage>
  );
}
