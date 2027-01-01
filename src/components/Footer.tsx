import React from 'react';
import { Link } from 'react-router-dom';
// The logo without its empty margin; 444 px wide is enough for sharp screens.
import logo from '../assets/denra-logo.png?w=444&format=webp';
import { useSeniorVisibility, seniorPath } from '../senioren/visibility';
import { useLanguage } from '../i18n/useLanguage';
import { useSiteContent } from '../content/SiteContentProvider';

export default function Footer() {
  const { t, language } = useLanguage();
  const seniors = useSeniorVisibility();
  const { business } = useSiteContent();
  const services = [
    { label: t('studio.sBathroom'), path: '/badkamerrenovatie' },
    { label: t('studio.sToilet'), path: '/wc-renovatie' },
    ...(seniors ? [{ label: 'Seniorenbadkamers', path: seniorPath() }] : []),
    { label: t('nav.interior'), path: '/binnenrenovatie' },
    { label: t('studio.costs'), path: '/badkamer-renovatie-kosten' },
  ];
  const company = [
    { label: t('nav.projects'), path: '/projecten' },
    { label: t('nav.reviews'), path: '/ervaringen' },
    { label: t('nav.about'), path: '/over-ons' },
    { label: t('nav.contact'), path: '/contact' },
    { label: t('common.calculatePrice'), path: '/configurator' },
  ];
  // The region pages, so visitors and search engines can reach them.
  const local = language === 'en'
    ? [{ label: 'Bathroom renovation Almere', path: '/badkamer-renovatie-almere' }, { label: 'Bathroom renovation Amsterdam', path: '/badkamer-renovatie-amsterdam' }, { label: 'Toilet renovation Almere', path: '/wc-renovatie-almere' }, { label: 'Toilet renovation Amsterdam', path: '/wc-renovatie-amsterdam' }]
    : [{ label: 'Badkamer renovatie Almere', path: '/badkamer-renovatie-almere' }, { label: 'Badkamer renovatie Amsterdam', path: '/badkamer-renovatie-amsterdam' }, { label: 'WC renovatie Almere', path: '/wc-renovatie-almere' }, { label: 'WC renovatie Amsterdam', path: '/wc-renovatie-amsterdam' }];
  const socials = [
    { label: 'Instagram', href: business.instagramUrl },
    { label: 'Facebook', href: business.facebookUrl },
    { label: 'TikTok', href: business.tiktokUrl },
  ].filter((social) => social.href);
  const column = (title: string, items: { label: string; path: string }[]) => (
    <nav aria-label={title}>
      <h2 className="st-label">{title}</h2>
      <ul>{items.map((item) => <li key={item.label}><Link to={item.path}>{item.label}</Link></li>)}</ul>
    </nav>
  );

  return (
    <footer className="st st-foot">
      <div className="st-wrap st-grid gap-y-12 pb-10 pt-[clamp(64px,8vw,112px)]">
        <div className="col-span-12 lg:col-span-4">
          <img loading="lazy" decoding="async" src={logo} alt="DENRA Badkamers" width={444} height={119} className="h-9 w-auto" />
          <p className="st-serif mt-6 max-w-[16em] text-[1.45rem] leading-snug">{t('studio.footerTagline')}</p>
          <p className="mt-6 text-[14px] leading-7 text-c-4a443d">
            <a href={`tel:${business.phoneLink}`} className="hover:text-c-272521">{business.phoneDisplay}</a><br />
            <a href={`mailto:${business.email}`} className="hover:text-c-272521">{business.email}</a><br />
            {language === 'en' ? business.addressEn || business.addressNl : business.addressNl}
          </p>
        </div>
        <div className="col-span-6 md:col-span-3 lg:col-span-2">{column(t('studio.navServices'), services)}</div>
        <div className="col-span-6 md:col-span-3 lg:col-span-2">{column(t('studio.footerCompany'), company)}</div>
        <div className="col-span-12 md:col-span-4 lg:col-span-3">{column(t('studio.footerLocal'), local)}</div>
        <div className="col-span-12 md:col-span-2 lg:col-span-1">
          <h2 className="st-label">{t('studio.footerFollow')}</h2>
          <ul>{socials.map((social) => <li key={social.label}><a href={social.href} target="_blank" rel="noopener noreferrer">{social.label}</a></li>)}</ul>
        </div>
      </div>

      <div className="st-wrap overflow-hidden" aria-hidden="true">
        <span className="st-wordmark">Denra</span>
      </div>

      <div className="st-wrap">
        <div className="st-foot-base flex flex-col gap-3 border-t border-c-272521/15 py-6 text-[12.5px] text-c-6e665c sm:flex-row sm:items-center sm:justify-between">
          <p>&copy; 2026 DENRA. {t('shared.allRightsReserved')}</p>
          <p className="flex flex-wrap gap-x-6 gap-y-2">
            <Link to="/algemene-voorwaarden" className="hover:text-c-272521">{t('shared.terms')}</Link>
            <a href="#main" className="hover:text-c-272521">{t('studio.footerTop')} ↑</a>
          </p>
        </div>
        <p data-chas-signed="" className="pb-4 text-xs text-c-6e665c"><a href="https://chas.nu/" target="_blank" rel="noopener noreferrer">Made by CHAS</a> · Ontwerp en code niet kopiëren zonder toestemming.</p>
      </div>
    </footer>
  );
}
