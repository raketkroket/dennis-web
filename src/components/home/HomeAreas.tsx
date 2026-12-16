import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { fill } from '../../i18n/format';
import { useSiteContent } from '../../content/SiteContentProvider';

// Where Denra works, as plain text and links in the page itself: the places come from the
// admin (Bedrijfsgegevens, werkgebied); Almere and Amsterdam link to their own pages.
const cityPages: Record<string, { bathroom: string; toilet: string }> = {
  Almere: { bathroom: '/badkamer-renovatie-almere', toilet: '/wc-renovatie-almere' },
  Amsterdam: { bathroom: '/badkamer-renovatie-amsterdam', toilet: '/wc-renovatie-amsterdam' },
};

export default function HomeAreas() {
  const { t } = useLanguage();
  const { business } = useSiteContent();
  const areas = business.serviceAreas;
  if (areas.length === 0) return null;

  return (
    <section className="st-sec st-areas bg-c-eae6de" aria-labelledby="st-areas-title">
      <div className="st-wrap">
        <div className="st-grid gap-y-6">
          <p className="st-label col-span-12 md:col-span-3 md:pt-3">{t('studio.areasLabel')}</p>
          <div className="col-span-12 md:col-span-8 lg:col-span-6">
            <h2 id="st-areas-title" className="st-h2">{t('studio.areasTitle')}</h2>
            <p className="st-text mt-6 max-w-[34rem]">{t('studio.areasText')}</p>
          </div>
        </div>

        <ul className="st-cities mt-12 md:mt-16">
          {areas.map((area) => {
            const pages = cityPages[area];
            return (
              <li key={area} data-linked={Boolean(pages)}>
                <span className="st-city">{area}</span>
                {pages && (
                  <span className="st-city-links">
                    <Link to={pages.bathroom} className="st-link">{fill(t('studio.areasBathroom'), { city: area })} <span aria-hidden="true">↗</span></Link>
                    <Link to={pages.toilet} className="st-link">{fill(t('studio.areasToilet'), { city: area })} <span aria-hidden="true">↗</span></Link>
                  </span>
                )}
              </li>
            );
          })}
          <li className="st-cities-end"><span className="st-city">{t('studio.areasEnd')}</span></li>
        </ul>
      </div>
    </section>
  );
}
