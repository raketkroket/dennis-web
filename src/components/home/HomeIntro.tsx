import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { fill } from '../../i18n/format';
import { averageRating } from '../../data/reviews';
import { usePublishedReviews } from '../../hooks/usePublishedReviews';
import { formatNumber } from '../../lib/calculator';
import { useSiteContent } from '../../content/SiteContentProvider';
import { useLocalized } from '../../i18n/format';
import { useStudy } from './useStudy';

// Who Denra is, in one sentence, and three figures set like a colophon.
export default function HomeIntro() {
  const { t, language } = useLanguage();
  const reviews = usePublishedReviews(language);
  const rating = averageRating(reviews);
  const study = useStudy();
  const pick = useLocalized();
  const { projects } = useSiteContent();
  const inset = study === 'b' ? projects.filter((project) => project.isFeatured && project.cover)[5] : undefined;
  const facts = [
    { value: t('aboutPage.experienceValue').replace(/\s.*$/, ''), label: t('studio.factYears') },
    { value: t('aboutPage.customersValue'), label: t('studio.factCustomers') },
    ...(rating === null ? [] : [{ value: `${formatNumber(rating, language, 1)} / 5`, label: fill(t('studio.factRating'), { count: reviews.length }) }]),
    // the admin saves a figure left empty as a space, which means: hide it
  ].filter((fact) => fact.value.trim());

  return (
    <section className="st-sec st-lit !pb-[clamp(72px,8vw,128px)]" data-light="right" aria-labelledby="st-intro-title">
      <div className="st-wrap st-grid gap-y-8">
        <div className="col-span-12 md:col-span-3">
          <p className="st-label md:pt-3">{t('studio.introLabel')}</p>
          {inset?.cover && <img className="st-intro-inset mt-10 aspect-[4/5] w-full max-w-[220px] object-cover" src={inset.cover.image.src} srcSet={inset.cover.image.srcSet} sizes="220px" alt={pick(inset.cover.altNl, inset.cover.altEn)} width={220} height={275} loading="lazy" decoding="async" />}
        </div>
        <div className="col-span-12 md:col-span-9 lg:col-span-8">
          <h2 id="st-intro-title" className="st-h2 max-w-[17em]">{t('studio.introStatement')}</h2>
          <div className="mt-10 grid gap-8 md:mt-14 md:grid-cols-[minmax(0,1fr)_auto] md:items-end md:gap-16">
            <p className="st-text max-w-[34rem]">{t('studio.introText')}</p>
            <Link to="/over-ons" className="st-link justify-self-start text-[14px]">{t('studio.introMore')} <span aria-hidden="true">↗</span></Link>
          </div>
          <dl className="st-facts mt-14 md:mt-20" aria-label={t('studio.factsLabel')}>
            {facts.map((fact) => (
              <div key={fact.label}>
                <dt>{fact.label}</dt>
                <dd>{fact.value}</dd>
              </div>
            ))}
          </dl>
        </div>
      </div>
    </section>
  );
}
