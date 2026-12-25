import React from 'react';
import HalfRoom from '../components/half/HalfRoom';
import { living as room } from '../components/half/living';
import DetailWall from '../components/service/DetailWall';
import ServicePage from '../components/service/ServicePage';
import WorkGrid from '../components/service/WorkGrid';
import { useLanguage } from '../i18n/useLanguage';

const pictures = ['binnen-stucwerk', 'binnen-schilderwerk', 'binnen-vloer', 'binnen-plafond'];

// The interior page: a living room that is painted and gets its floor while you scroll, the four crafts
// from close by, and finished rooms.
export default function Binnenrenovatie() {
  const { t } = useLanguage();
  const list = (key: string) => t(`interiorPage.${key}`).split('|');
  const [services, serviceDescriptions, serviceAlts] = ['services', 'serviceDescriptions', 'serviceAlts'].map(list);

  return (
    <ServicePage questions="binnen">
      <HalfRoom
        room={room}
        title={t('interiorPage.title')}
        lead={t('halfRoom.lead')}
        scroll={t('interiorPage.scroll')}
        closing={t('interiorPage.closing')}
        consultation={t('interiorPage.consultation')}
        caption={t('interiorPage.roomCaption')}
        alt={t('interiorPage.roomAlt')}
      />

      <section aria-labelledby="binnen-diensten-heading">
        <div className="st-wrap sv-intro sv-intro-grid">
          <h2 id="binnen-diensten-heading" className="st-h2">{t('interiorPage.servicesTitle')}</h2>
          <div><p className="sv-lead">{t('interiorPage.description')}</p></div>
        </div>
        <DetailWall ratio={0.75} details={pictures.map((picture, index) => ({ picture, alt: serviceAlts[index] ?? '', title: services[index] ?? '', text: serviceDescriptions[index] ?? '' }))} note={t('interiorPage.seeNote')} />
      </section>

      <WorkGrid category="interieur" title={t('site.relatedInterior')} id="binnen-projecten" />
    </ServicePage>
  );
}
