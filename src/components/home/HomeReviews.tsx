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

/** The opening sentences of a review, up to about `limit` characters. */
function opening(text: string, limit = 170): { text: string; cut: boolean } {
  const sentences = text.match(/[^.!?]+[.!?]+/g) ?? [text];
  let result = '';
  for (const sentence of sentences) {
    if (result && result.length + sentence.length > limit) break;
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
    <section className="st-sec" aria-labelledby="st-reviews-title">
      <div className="st-wrap">
        <div className="st-grid gap-y-8 border-t border-c-272521/15 pt-8">
          <div className="col-span-12 flex flex-col items-start md:col-span-3">
            <h2 id="st-reviews-title" className="st-label">{t('studio.reviewsLabel')}</h2>
            {rating !== null && (
              <p className="mt-6 md:mt-10">
                <span className="st-serif st-nums block text-[2.4rem] leading-none">{fill(t('studio.reviewsScore'), { rating: formatNumber(rating, language, 1) })}</span>
                <span className="st-small mt-2 block">{fill(t('studio.reviewsCount'), { count: reviews.length })}</span>
              </p>
            )}
            <Link to="/ervaringen" className="st-link mt-6 text-[14px]">{t('studio.reviewsAll')} <span aria-hidden="true">↗</span></Link>
          </div>
          <figure className="col-span-12 md:col-span-9 lg:col-span-8">
            <blockquote className="st-quote">“{leadQuote.text}{leadQuote.cut ? ' …' : ''}”</blockquote>
            <figcaption className="st-quote-by mt-8">
              <span>{lead.name}</span>
              <span>{source(lead)}</span>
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
                    <figcaption className="st-quote-by">
                      <span>{review.name}</span>
                      <span>{source(review)}</span>
                    </figcaption>
                  </figure>
                );
              })}
            </div>
          </div>
        )}
      </div>
    </section>
  );
}
