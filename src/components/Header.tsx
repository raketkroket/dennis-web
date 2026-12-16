import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
// The logo without its empty margin; 444 px wide is enough for sharp screens.
import logo from '../assets/denra-logo.png?w=444&format=webp';
import LanguageSwitcher from './LanguageSwitcher';
import { useLanguage } from '../i18n/useLanguage';
import { useSiteContent } from '../content/SiteContentProvider';

export default function Header() {
  const location = useLocation();
  const { t } = useLanguage();
  const { business } = useSiteContent();
  // Over the film at the top of the home page the header is clear; it turns to paper once you scroll.
  const overFilm = location.pathname === '/';
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const servicesRef = useRef<HTMLDivElement>(null);

  const services = [
    { label: t('studio.sBathroom'), path: '/badkamerrenovatie' },
    { label: t('studio.sToilet'), path: '/wc-renovatie' },
    { label: t('nav.interior'), path: '/binnenrenovatie' },
    { label: t('studio.costs'), path: '/badkamer-renovatie-kosten' },
  ];
  const links = [
    { label: t('nav.projects'), path: '/projecten' },
    { label: t('nav.about'), path: '/over-ons' },
    { label: t('nav.contact'), path: '/contact' },
  ];

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 24);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    setServicesOpen(false);
  }, [location.pathname]);

  // The services menu closes on Escape and on a click or focus outside it.
  useEffect(() => {
    if (!servicesOpen) return undefined;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent ? event.key === 'Escape' : !servicesRef.current?.contains(event.target as Node)) setServicesOpen(false);
    };
    document.addEventListener('keydown', close);
    document.addEventListener('pointerdown', close);
    document.addEventListener('focusin', close);
    return () => {
      document.removeEventListener('keydown', close);
      document.removeEventListener('pointerdown', close);
      document.removeEventListener('focusin', close);
    };
  }, [servicesOpen]);

  useEffect(() => {
    if (!drawerOpen) return undefined;
    const original = document.body.style.overflow;
    const onKey = (event: KeyboardEvent) => { if (event.key === 'Escape') setDrawerOpen(false); };
    document.body.style.overflow = 'hidden';
    window.addEventListener('keydown', onKey);
    return () => {
      document.body.style.overflow = original;
      window.removeEventListener('keydown', onKey);
    };
  }, [drawerOpen]);

  const tone = overFilm && !scrolled && !drawerOpen ? 'clear' : 'paper';
  const servicesActive = services.some((service) => service.path === location.pathname);

  return (
    <>
      {/* First stop for keyboard users: straight past the navigation. */}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-c-382d26 focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-c-f7f5f0">{t('site.skipToContent')}</a>
      <header className="st st-head" data-tone={tone}>
        <div className="st-wrap">
          <Link to="/" className="flex shrink-0 items-center" aria-label="DENRA Badkamers, home">
            <img src={logo} alt="DENRA Badkamers" width={444} height={119} className="st-logo" />
          </Link>

          <nav className="st-nav" aria-label={t('nav.primaryNav')}>
            <div className="relative" ref={servicesRef}>
              <button
                type="button"
                className="st-nav-link"
                aria-expanded={servicesOpen}
                aria-controls="st-services-menu"
                aria-current={servicesActive ? 'page' : undefined}
                onClick={() => setServicesOpen((open) => !open)}
              >
                {t('studio.navServices')}
                <svg width="9" height="6" viewBox="0 0 9 6" aria-hidden="true" className={`transition-transform duration-300 ${servicesOpen ? 'rotate-180' : ''}`}><path d="M.5.75 4.5 4.75 8.5.75" fill="none" stroke="currentColor" /></svg>
              </button>
              {servicesOpen && (
                <div id="st-services-menu" className="st-menu">
                  {services.map((service) => <Link key={service.path} to={service.path}>{service.label}</Link>)}
                </div>
              )}
            </div>
            {links.map((link) => (
              <Link key={link.path} to={link.path} className="st-nav-link" aria-current={location.pathname === link.path ? 'page' : undefined}>{link.label}</Link>
            ))}
            <LanguageSwitcher />
            <Link to="/configurator" className="st-nav-cta">{t('common.calculatePrice')}</Link>
          </nav>

          <div className="flex items-center gap-3 min-[1100px]:hidden">
            <Link to="/configurator" className="st-head-cta-short">{t('common.calculatePrice')}</Link>
            <button
              type="button"
              className="st-burger"
              onClick={() => setDrawerOpen((open) => !open)}
              aria-label={drawerOpen ? t('nav.closeMenu') : t('nav.openMenu')}
              aria-expanded={drawerOpen}
              aria-controls="st-drawer"
            >
              <span /><span />
            </button>
          </div>
        </div>
      </header>

      {drawerOpen && (
        <div id="st-drawer" className="st st-drawer" role="dialog" aria-modal="true" aria-label={t('nav.menu')}>
          <nav className="st-wrap flex min-h-full flex-col pb-[calc(28px+env(safe-area-inset-bottom))] pt-6" aria-label={t('nav.navigation')}>
            <Link to="/" className="st-drawer-link">{t('nav.home')}</Link>
            <Link to="/projecten" className="st-drawer-link">{t('nav.projects')}</Link>
            <div className="border-b border-c-272521/15 py-4">
              <span className="st-label">{t('studio.navServicesMenu')}</span>
              <ul className="mt-2">
                {services.map((service) => (
                  <li key={service.path}><Link to={service.path} className="flex min-h-11 items-center text-[17px]">{service.label}</Link></li>
                ))}
              </ul>
            </div>
            <Link to="/ervaringen" className="st-drawer-link">{t('nav.reviews')}</Link>
            <Link to="/over-ons" className="st-drawer-link">{t('nav.about')}</Link>
            <Link to="/contact" className="st-drawer-link">{t('nav.contact')}</Link>
            <div className="mt-auto flex flex-col gap-3 pt-10">
              <Link to="/configurator" className="st-btn w-full justify-between">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
              <div className="flex items-center justify-between gap-4 pt-2 text-[14px]">
                <a href={`tel:${business.phoneLink}`} className="st-link">{business.phoneDisplay}</a>
                <a href={`https://wa.me/${business.whatsappNumber}`} target="_blank" rel="noopener noreferrer" className="st-link">WhatsApp</a>
                <LanguageSwitcher />
              </div>
            </div>
          </nav>
        </div>
      )}
    </>
  );
}
