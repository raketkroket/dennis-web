import React, { useState } from 'react';
import { m } from 'framer-motion';
import { ArrowRight, Star } from 'lucide-react';
import { Link } from 'react-router-dom';
import { reviewCategory, averageRating } from '../data/reviews';
import ReviewCard from './ReviewCard';
import { useLanguage } from '../i18n/useLanguage';
import { formatNumber } from '../lib/calculator';
import { usePublishedReviews } from '../hooks/usePublishedReviews';

interface ReviewsSectionProps {
  preview?: boolean;
  showIntro?: boolean;
}

const filters = ['Alle', 'Badkamer', 'Toilet', 'Renovatie', 'Aanbouw'] as const;

export default function ReviewsSection({ preview = false, showIntro = true }: ReviewsSectionProps) {
  const { language, t } = useLanguage();
  const reviews = usePublishedReviews(language);
  const translatedFilters = [t('reviewsPage.filterAll'), t('reviewsPage.filterBathroom'), t('reviewsPage.filterToilet'), t('reviewsPage.filterRenovation'), t('reviewsPage.filterExtension')];
  const [activeFilter, setActiveFilter] = useState<(typeof filters)[number]>('Alle');
  const displayedReviews = preview ? reviews.slice(0, 3) : reviews.filter((review) => activeFilter === 'Alle' || reviewCategory(review) === activeFilter);
  const rating = averageRating(reviews);
  const averageRatingText = rating === null ? '–' : formatNumber(rating, language, 1);

  return (
    <section className="dh-lit dh-sec relative overflow-hidden" aria-labelledby={showIntro ? 'ervaringen-heading' : 'ervaringen-lijst-heading'}>
      <div className="dh-wrap">
        {!showIntro && <h2 id="ervaringen-lijst-heading" className="sr-only">{t('shared.customerReviews')}</h2>}
        {showIntro && <div className="grid gap-10 lg:grid-cols-[1fr_auto] lg:items-end">
          <div className="max-w-2xl">
            <span className="dh-kicker">{t('shared.customerReviews')}</span>
            <h2 id="ervaringen-heading" className="dh-title">{t('shared.whatCustomersSay')}</h2>
            <p className="dh-lead">{t('shared.reviewsDescription')}</p>
          </div>
          <div className="dh-panel dh-rating justify-self-start">
            <p className="v">{averageRatingText}</p>
            <div className="s" aria-hidden="true">{[1, 2, 3, 4, 5].map((star) => <Star key={star} size={15} fill="currentColor" strokeWidth={0} />)}</div>
            <p className="c">{reviews.length} {t('reviewsPage.experiencesCount')}</p>
          </div>
        </div>}
        {!preview && <div className="mt-10 overflow-x-auto pb-2 [scrollbar-width:none]" role="group" aria-label={t('shared.filterReviews')}><div className="dh-filters min-w-max">{filters.map((filter, index) => <button key={filter} type="button" onClick={() => setActiveFilter(filter)} aria-pressed={activeFilter === filter}>{translatedFilters[index]}</button>)}</div></div>}
        {preview ? <div className="mt-14 grid gap-5 lg:grid-cols-[1.12fr_0.88fr] lg:items-stretch"><ReviewCard review={displayedReviews[0]} featured /><div className="grid gap-5"><ReviewCard review={displayedReviews[1]} compact /><ReviewCard review={displayedReviews[2]} compact /></div></div> : <div className="mt-10 grid gap-5 md:grid-cols-2 xl:grid-cols-3">{displayedReviews.map((review, index) => <m.div key={review.id} initial={{ opacity: 0, y: 12 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.32, delay: index * 0.025, ease: 'easeOut' }} className="min-w-0"><ReviewCard review={review} featured={index === 0} /></m.div>)}</div>}
        {preview && <div className="mt-12"><Link to="/ervaringen" className="dh-btn dh-btn-quiet">{t('shared.viewAllReviews')} <ArrowRight size={16} className="dh-arrow" aria-hidden="true" /></Link></div>}
      </div>
    </section>
  );
}
