import React from 'react';
import { Link } from 'react-router-dom';
import { ArrowRight, Star } from 'lucide-react';
import { m } from 'framer-motion';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ReviewForm from '../components/ReviewForm';
import ReviewsSection from '../components/ReviewsSection';
import WhatsAppButton from '../components/WhatsAppButton';
import ServiceLinks from '../components/ServiceLinks';
import { useLanguage } from '../i18n/useLanguage';
import { useStartedOnClient } from '../lib/hydration';
import { formatNumber } from '../lib/calculator';
import { averageRating } from '../data/reviews';
import { usePublishedReviews } from '../hooks/usePublishedReviews';

export default function Ervaringen() {
  const { language, t } = useLanguage();
  // First page load: show the prerendered content at once; animate on later visits.
  const animateIn = useStartedOnClient();
  const reviews = usePublishedReviews(language);
  const rating = averageRating(reviews);
  const averageRatingText = rating === null ? '–' : formatNumber(rating, language, 1);
  const headline = t('reviewsPage.headline').split('|');

  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="pt-[74px]">
        <section className="denra-review-background overflow-hidden px-6 py-20 md:py-24 lg:px-8" aria-labelledby="ervaringen-hero-heading">
          <div className="mx-auto grid max-w-7xl gap-12 lg:grid-cols-[1.12fr_0.88fr] lg:items-end">
            <m.div initial={animateIn && { opacity: 0, y: 24 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.7, ease: [0.22, 1, 0.36, 1] }}>
              <div className="mb-6 flex items-center gap-3"><div className="denra-line" /><span className="denra-label">{t('reviewsPage.experiences')}</span></div>
              <h1 id="ervaringen-hero-heading" className="max-w-3xl font-serif text-5xl font-semibold leading-[0.96] text-c-231a12 md:text-6xl lg:text-7xl">{headline[0]}<br />{headline[1]}</h1>
            </m.div>
            <m.div initial={animateIn && { opacity: 0, y: 18 }} animate={{ opacity: 1, y: 0 }} transition={{ duration: 0.65, delay: 0.14, ease: [0.22, 1, 0.36, 1] }} className="border-l border-c-bdaa95/60 pl-6 md:pl-8">
              <div className="flex items-end gap-4"><div><div className="mb-2 flex gap-1 text-c-8b6b45" aria-hidden="true">{[1, 2, 3, 4, 5].map((star) => { const share = rating === null ? 0 : Math.min(1, Math.max(0, rating - star + 1)); return <span key={star} className="relative inline-flex"><Star size={16} fill="none" />{share > 0 && <span className="absolute inset-y-0 left-0 overflow-hidden" style={{ width: `${share * 100}%` }}><Star size={16} fill="currentColor" className="max-w-none" /></span>}</span>; })}</div><p className="font-serif text-5xl font-semibold leading-none text-c-231a12">{averageRatingText}<span className="ml-1 text-xl text-c-8a7a6a">/ 5</span></p></div><p className="pb-1 text-[10px] font-medium uppercase tracking-[0.15em] leading-relaxed text-c-6b5d50">{t('reviewsPage.basedOn')}<br />{reviews.length} {t('reviewsPage.experiencesCount')}</p></div>
              <p className="mt-8 max-w-md font-serif text-xl leading-relaxed text-c-514237">{t('reviewsPage.statement')}</p>
            </m.div>
          </div>
        </section>
        <ReviewsSection showIntro={false} />
        <ReviewForm />
        <section className="bg-c-231a12 px-6 py-20 text-c-f6f0e8 lg:px-8" aria-labelledby="ervaringen-cta-heading">
          <div className="mx-auto max-w-7xl border-y border-c-cfbca7/25 py-12 md:flex md:items-end md:justify-between md:gap-10">
            <div className="max-w-2xl"><p className="denra-label mb-5 !text-c-cfbca7">{t('reviewsPage.ownRenovation')}</p><h2 id="ervaringen-cta-heading" className="font-serif text-4xl font-semibold leading-tight md:text-5xl">{t('reviewsPage.ctaTitle')}</h2><p className="mt-5 max-w-xl leading-relaxed text-c-ddd3c5">{t('reviewsPage.ctaDescription')}</p><ServiceLinks /></div>
            <div className="mt-8 flex flex-col gap-3 sm:flex-row md:mt-0"><Link to="/contact" className="denra-button-primary !bg-c-f6f0e8 !text-c-231a12 hover:!bg-white">{t('bathroomPage.consultation')} <ArrowRight size={16} /></Link><Link to="/configurator" className="denra-button-secondary !border-c-cfbca7/45 !bg-transparent !text-c-f6f0e8 hover:!bg-white/10">{t('common.calculatePrice')}</Link></div>
          </div>
        </section>
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}