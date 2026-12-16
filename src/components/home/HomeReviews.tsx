import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { fill } from '../../i18n/format';
import { averageRating, type Review } from '../../data/reviews';
import { usePublishedReviews } from '../../hooks/usePublishedReviews';
import { formatNumber } from '../../lib/calculator';

// Genuine reviews, word for word, picked by hand. A review hidden in the admin
// drops out of this list on its own.
const quoteIds = ['google-karim-m-2026', 'google-c-f-2026', 'google-arr-sastro-2026', 'partoredjo-2019'];

/** The opening sentences of a review, up to about 160 characters. */
function opening(text: string): { text: string; cut: boolean } {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  let result = '';
  for (const sentence of sentences) {
    if (result && result.length + sentence.length > 170) break;
    result += sentence;
  }
  result = result.trim();
  return { text: result, cut: result.length < text.trim().length };
}

const source = (review: Review) => [review.project, review.city].filter(Boolean).join(', ');

export default function HomeReviews() {
  const { t, language } = useLanguage();
  const reviews = usePublishedReviews(language);
  const picked = quoteIds.map((id) => reviews.find((review) => review.id === id)).filter((review): review is Review => Boolean(review));
  if (picked.length === 0) return null;
  const [lead, ...rest] = picked;
  const leadQuote = opening(lead.text);
  const rating = averageRating(reviews);

  return (
    <section className="st-sec st-lit" data-light="right" aria-labelledby="st-reviews-title">
      <div className="st-wrap">
        <div className="st-grid gap-y-8 border-t border-c-272521/15 pt-8">
          <div className="col-span-12 md:col-span-3">
            <h2 id="st-reviews-title" className="st-label">{t('studio.reviewsLabel')}</h2>
            {rating !== null && (
              <p className="mt-6 md:mt-10">
                <span className="st-serif st-nums block text-[2.4rem] leading-none">{fill(t('studio.reviewsScore'), { rating: formatNumber(rating, language, 1) })}</span>
                <span className="st-small mt-2 block">{fill(t('studio.reviewsCount'), { count: reviews.length })}</span>
              </p>
            )}
          </div>
          <figure className="col-span-12 md:col-span-9 lg:col-span-8">
            <blockquote className="st-quote">“{leadQuote.text}{leadQuote.cut ? ' …' : ''}”</blockquote>
            <figcaption className="mt-8 flex flex-wrap items-baseline gap-x-6 gap-y-2 text-[14px]">
              <span className="font-medium">{lead.name}</span>
              <span className="st-small">{source(lead)}</span>
            </figcaption>
          </figure>
        </div>

        {rest.length > 0 && (
          <div className="st-grid">
            <div className="st-quote-more col-span-12 md:col-start-4 md:col-span-9">
              {rest.slice(0, 3).map((review) => {
                const quote = opening(review.text);
                return (
                  <figure key={review.id}>
                    <blockquote>
                      <p>“{quote.text}{quote.cut ? ' …' : ''}”</p>
                    </blockquote>
                    <figcaption className="mt-4 text-[13px]">
                      <span className="font-medium">{review.name}</span>
                      <span className="st-small block">{source(review)}</span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        )}

        <div className="st-grid mt-14">
          <Link to="/ervaringen" className="st-link col-span-12 justify-self-start text-[14px] md:col-start-4">{t('studio.reviewsAll')} <span aria-hidden="true">↗</span></Link>
        </div>
      </div>
    </section>
  );
}
