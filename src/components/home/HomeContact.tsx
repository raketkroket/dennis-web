import React from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { useSiteContent } from '../../content/SiteContentProvider';
import { useStudy } from './useStudy';

// The one dark band: every way to reach Denra, and where Denra works.
export default function HomeContact() {
  const { t, language } = useLanguage();
  const { business } = useSiteContent();
  const rows: { label: string; value: string; href: string; external?: boolean; route?: boolean }[] = [
    { label: t('studio.contactPhone'), value: business.phoneDisplay, href: `tel:${business.phoneLink}` },
    { label: t('studio.contactWhatsapp'), value: t('studio.contactWhatsappValue'), href: `https://wa.me/${business.whatsappNumber}`, external: true },
    { label: t('studio.contactEmail'), value: business.email, href: `mailto:${business.email}` },
    { label: t('studio.contactForm'), value: t('studio.contactFormValue'), href: '/contact', route: true },
    { label: t('studio.contactCalc'), value: t('studio.contactCalcValue'), href: '/configurator', route: true },
  ];
  const areas = business.serviceAreas;
  const study = useStudy();

  return (
    <section className="st-dark st-sec" aria-labelledby="st-contact-title">
      <div className="st-wrap st-grid gap-y-14">
        <div className="col-span-12 lg:col-span-6">
          <p className="st-label">{t('studio.contactLabel')}</p>
          <h2 id="st-contact-title" className="st-h2 mt-6 max-w-[12em] !text-[clamp(2.4rem,4.2vw,4.25rem)]">{t('studio.contactTitle')}</h2>
          <p className="mt-6 max-w-[26rem] text-[15.5px] leading-relaxed text-c-f7f5f0/75">{t('studio.contactText')}</p>
        </div>
        <ul className="st-contact-list col-span-12 lg:col-span-5 lg:col-start-8 lg:pt-3">
          {rows.map((row) => {
            const inner = (
              <>
                <span className="st-label">{row.label}</span>
                <span className="st-serif st-nums">{row.value}</span>
                <span className="st-arrow" aria-hidden="true">↗</span>
              </>
            );
            return (
              <li key={row.label}>
                {row.route
                  ? <Link to={row.href}>{inner}</Link>
                  : <a href={row.href} {...(row.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{inner}</a>}
              </li>
            );
          })}
        </ul>

        {study === 'c' && (
          <div className="st-marquee col-span-12" aria-hidden="true">
            <div>{[...areas, ...areas].map((area, index) => <span key={`${area}-${index}`}>{area}</span>)}</div>
          </div>
        )}
        <div className="col-span-12 grid gap-8 border-t border-c-f7f5f0/20 pt-8 md:grid-cols-12 md:gap-x-[var(--st-gap)]">
          <p className="st-label md:col-span-3">{t('studio.contactRegions')}</p>
          <p className="st-serif text-[1.35rem] leading-[1.45] text-c-f7f5f0/90 md:col-span-6">
            {areas.join(', ')} {t('studio.contactRegionsEnd')}.
          </p>
          <p className="md:col-span-3 md:text-right">
            <span className="st-label">{t('studio.contactHours')}</span>
            <span className="mt-2 block text-[14px] text-c-f7f5f0/80">{language === 'en' ? business.hoursEn || business.hoursNl : business.hoursNl}</span>
          </p>
        </div>
      </div>
    </section>
  );
}
