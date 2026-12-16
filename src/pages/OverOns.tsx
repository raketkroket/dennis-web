import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppButton from '../components/WhatsAppButton';
import HomeContact from '../components/home/HomeContact';
import { useScrollMotion } from '../components/home/useScrollMotion';
import { sitePhotos } from '../data/sitePhotos';
import { pagePhotoAlt, usePagePhoto } from '../content/pagePhotos';
import { useLanguage } from '../i18n/useLanguage';
import { fill } from '../i18n/format';
import { altForSrc } from '../content/photoAlt';
import { averageRating } from '../data/reviews';
import { usePublishedReviews } from '../hooks/usePublishedReviews';
import { formatNumber } from '../lib/calculator';

// Who Denra is, set like the home page: a statement, two photos, three figures,
// then what Denra stands for and promises, as text between hairlines.
export default function OverOns() {
  const { t, language } = useLanguage();
  const detailPhoto = usePagePhoto('aboutDetail');
  const mainPhoto = usePagePhoto('aboutMain');
  const reviews = usePublishedReviews(language);
  const rating = averageRating(reviews);
  useScrollMotion('over-ons');

  const valueTitles = t('aboutPage.values').split('|');
  const valueDescriptions = t('aboutPage.valueDescriptions').split('|');
  const promises = t('aboutPage.promises').split('|');
  const facts = [
    { value: t('aboutPage.experienceValue').replace(/\s.*$/, ''), label: t('studio.factYears') },
    { value: t('aboutPage.customersValue'), label: t('studio.factCustomers') },
    ...(rating === null ? [] : [{ value: `${formatNumber(rating, language, 1)} / 5`, label: fill(t('studio.factRating'), { count: reviews.length }) }]),
  ];

  return (
    <div className="st">
      <Header />
      <main id="main" tabIndex={-1} className="pt-[var(--header-height)]">
        <section className="st-sec st-page-head" aria-labelledby="about-title">
          <div className="st-wrap st-grid gap-y-8">
            <p className="st-label col-span-12 md:col-span-3 md:pt-4">{t('aboutPage.label')}</p>
            <div className="col-span-12 md:col-span-9">
              <h1 id="about-title" className="st-page-title">{t('aboutPage.title').split('|').join(' ')}</h1>
              <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-2 md:gap-[var(--st-gap)]">
                <p className="st-text max-w-[32rem]">{t('aboutPage.description')}</p>
                <p className="st-text max-w-[32rem]">{t('aboutPage.intro')}</p>
              </div>
              <div className="mt-10 flex flex-wrap items-center gap-x-10 gap-y-5">
                <Link to="/contact" className="st-btn">{t('aboutPage.consultation')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
                <Link to="/projecten" className="st-link text-[14px]">{t('aboutPage.viewProjects')} <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
          </div>
        </section>

        <section className="st-about-photos" aria-label={t('aboutPage.heroAria')}>
          <div className="st-wrap st-grid gap-y-10">
            <figure className="st-about-photo col-span-12 md:col-span-8">
              <img
                src={mainPhoto?.image.src ?? sitePhotos[0]}
                srcSet={mainPhoto?.image.srcSet}
                sizes="(min-width: 768px) 66vw, 100vw"
                alt={mainPhoto ? pagePhotoAlt(mainPhoto, language) : altForSrc(sitePhotos[0], language) ?? t('aboutPage.imageBathroomAlt')}
                decoding="async"
              />
            </figure>
            <div className="col-span-12 flex flex-col gap-8 md:col-span-4">
              <figure className="st-about-photo st-about-detail">
                <img
                  src={detailPhoto?.image.src ?? sitePhotos[3]}
                  srcSet={detailPhoto?.image.srcSet}
                  sizes="(min-width: 768px) 33vw, 100vw"
                  alt={detailPhoto ? pagePhotoAlt(detailPhoto, language) : altForSrc(sitePhotos[3], language) ?? t('aboutPage.imageDetailsAlt')}
                  loading="lazy"
                  decoding="async"
                />
              </figure>
              <blockquote className="st-quote">{t('aboutPage.quote')}</blockquote>
            </div>
          </div>
          <div className="st-wrap st-grid mt-16 md:mt-24">
            <dl className="st-facts col-span-12 md:col-start-4 md:col-span-9" aria-label={t('studio.factsLabel')}>
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>

        <section className="st-sec" aria-labelledby="waarom-heading">
          <div className="st-wrap st-grid gap-y-8">
            <p className="st-label col-span-12 md:col-span-3 md:pt-3">{t('aboutPage.whyLabel')}</p>
            <div className="col-span-12 md:col-span-9 lg:col-span-7">
              <h2 id="waarom-heading" className="st-h2">{t('aboutPage.whyTitle')}</h2>
              <p className="st-text mt-6 max-w-[34rem]">{t('aboutPage.whyDescription')}</p>
            </div>
            <ul className="st-values col-span-12 mt-6 md:col-start-4 md:col-span-9">
              {valueTitles.map((title, index) => (
                <li key={title}>
                  <h3 className="st-serif">{title}</h3>
                  <p className="st-small mt-3">{valueDescriptions[index]}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>

        <section className="st-sec bg-c-eae6de" aria-labelledby="belofte-heading">
          <div className="st-wrap st-grid gap-y-10">
            <div className="col-span-12 md:col-span-5">
              <p className="st-label">{t('aboutPage.promiseLabel')}</p>
              <h2 id="belofte-heading" className="st-h2 mt-6 max-w-[11em]">{t('aboutPage.promiseTitle')}</h2>
              <p className="st-text mt-6 max-w-[28rem]">{t('aboutPage.promiseDescription')}</p>
            </div>
            <ul className="st-promises col-span-12 md:col-start-7 md:col-span-6 md:pt-2">
              {promises.map((promise) => <li key={promise} className="st-serif">{promise}</li>)}
            </ul>
          </div>
        </section>

        <HomeContact />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
