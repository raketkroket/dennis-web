import React, { useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { photoLibrary } from '../../content/photoLibrary';
import { photoAlt } from '../../content/photoAlt';
import { pagePhotoAlt, usePagePhoto } from '../../content/pagePhotos';
import { useStudy } from './useStudy';

// An index of what Denra does. Pointing at a line shows a finished room of that kind.
export default function HomeServices() {
  const { t, language } = useLanguage();
  const chosenPhoto = usePagePhoto('homeServices');
  const [active, setActive] = useState(0);
  const study = useStudy();
  const specHead = t('studio.specHead').split('|');
  const services = [
    { title: t('studio.sBathroom'), desc: t('marketing.bathroomServiceDesc'), path: '/badkamerrenovatie', photo: 'badkamer-5' },
    { title: t('studio.sToilet'), desc: t('marketing.toiletServiceDesc'), path: '/wc-renovatie', photo: 'wc-72934' },
    { title: t('studio.sFloors'), desc: t('marketing.floorServiceDesc'), path: '/binnenrenovatie', photo: 'binnen-22' },
    { title: t('studio.sCeilings'), desc: t('marketing.ceilingServiceDesc'), path: '/binnenrenovatie', photo: 'binnen-woonkamer-56' },
    { title: t('studio.sPlaster'), desc: t('marketing.plasterServiceDesc'), path: '/binnenrenovatie', photo: 'binnenrenovatie-1' },
    { title: t('studio.sPainting'), desc: t('marketing.paintingServiceDesc'), path: '/binnenrenovatie', photo: 'binnen-223' },
  ].map((service) => ({ ...service, image: photoLibrary[service.photo], alt: photoAlt[service.photo]?.[language] ?? service.title }));
  // A photo chosen in the admin for this spot stands in for the first service.
  const photos = services.map((service, index) => index === 0 && chosenPhoto
    ? { src: chosenPhoto.image.src, srcSet: chosenPhoto.image.srcSet, alt: pagePhotoAlt(chosenPhoto, language) }
    : { src: service.image.src, srcSet: service.image.srcSet, alt: service.alt });

  return (
    <section className="st-sec st-services-sec bg-c-eae6de" aria-labelledby="st-services-title">
      <div className="st-wrap">
        <div className="st-grid gap-y-6">
          <p className="st-label col-span-12 md:col-span-3 md:pt-3">{t('studio.servicesLabel')}</p>
          <h2 id="st-services-title" className="st-h2 col-span-12 md:col-span-8 lg:col-span-6">{t('studio.servicesTitle')}</h2>
        </div>

        <div className="st-services mt-12 md:mt-20">
          <div className="st-services-photo">
            {photos.map((photo, index) => (
              <img key={photo.src} src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 1024px) 36vw, 1px" alt={index === active ? photo.alt : ''} aria-hidden={index !== active} data-on={index === active} width={1086} height={1448} loading="lazy" decoding="async" />
            ))}
          </div>
          <div className="st-index-col">
          {study === 'e' && (
            <div className="st-spec-head st-label" aria-hidden="true">
              <span>{specHead[0]}</span><span>{specHead[1]}</span><span className="hidden lg:block">{specHead[2]}</span>
            </div>
          )}
          <ol className="st-index">
            {services.map((service, index) => (
              <li key={service.title}>
                <Link to={service.path} onMouseEnter={() => setActive(index)} onFocus={() => setActive(index)}>
                  <span className="st-index-num" aria-hidden="true" data-post={study === 'e' ? specHead[0] : undefined}>{String(index + 1).padStart(2, '0')}</span>
                  <span className="st-index-title">{service.title}</span>
                  <span className="st-index-desc">{service.desc}</span>
                  <img className="st-index-thumb" src={photos[index].src} srcSet={photos[index].srcSet} sizes="64px" alt="" width={64} height={80} loading="lazy" decoding="async" />
                  <span className="st-arrow" aria-hidden="true">↗</span>
                </Link>
              </li>
            ))}
          </ol>
          </div>
        </div>
      </div>
    </section>
  );
}
