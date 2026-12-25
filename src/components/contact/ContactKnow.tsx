import React from 'react';
import { Link } from 'react-router-dom';
import { FaqDetails } from '../FaqList';
import type { FaqPage } from '../../content/defaults';
import { useFaqItems } from '../../content/useFaqItems';
import { cityPages } from '../../content/cityPages';
import { useLanguage } from '../../i18n/useLanguage';
import { fill } from '../../i18n/format';
import { useSiteContent } from '../../content/SiteContentProvider';

// Contact, after the letter: one beige wall in window light with the questions from the admin
// beside the service area. Every place is plain text in the page, and Almere and Amsterdam link
// to their own pages, so the page keeps all of its places and links in compact form. The light is
// its own element, so scrolling moves only that element (see useScrollMotion).
export default function ContactKnow({ pages = ['algemeen'] }: { pages?: FaqPage[] } = {}) {
  const { t } = useLanguage();
  const { business } = useSiteContent();
  const questions = useFaqItems(pages);
  const areas = business.serviceAreas;
  if (!questions.length && !areas.length) return null;
  const linked = areas.filter((area) => cityPages[area]);

  return (
    <div className="ct-know st-lit" data-light="right">
      <span className="st-lit-layer" aria-hidden="true" />
      <div className="st-wrap st-grid ct-know-grid">
        {questions.length > 0 && (
          <section className="ct-know-faq" aria-labelledby="contact-faq-heading">
            <p className="st-label">{t('site.faqLabel')}</p>
            <h2 id="contact-faq-heading" className="st-h2 ct-know-title">{t('site.faqTitle')}</h2>
            <FaqDetails items={questions} />
          </section>
        )}
        {areas.length > 0 && (
          <section className="ct-know-area" aria-labelledby="contact-area-heading">
            <p className="st-label">{t('studio.areasLabel')}</p>
            <h2 id="contact-area-heading" className="ct-area-title">{t('studio.areasTitle')}</h2>
            <p className="ct-area-text">{t('studio.areasText')}</p>
            <ul className="ct-cities">
              {areas.map((area) => <li key={area}>{area}</li>)}
              <li className="ct-cities-end">{t('studio.areasEnd')}</li>
            </ul>
            {linked.length > 0 && (
              <ul className="ct-city-links">
                {linked.map((area) => (
                  <li key={`${area}-bathroom`}>
                    <Link to={cityPages[area].bathroom} className="st-link">{fill(t('studio.areasBathroom'), { city: area })} <span aria-hidden="true">↗</span></Link>
                  </li>
                ))}
                {linked.map((area) => (
                  <li key={`${area}-toilet`}>
                    <Link to={cityPages[area].toilet} className="st-link">{fill(t('studio.areasToilet'), { city: area })} <span aria-hidden="true">↗</span></Link>
                  </li>
                ))}
              </ul>
            )}
          </section>
        )}
      </div>
    </div>
  );
}
