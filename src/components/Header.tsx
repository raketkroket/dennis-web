import React, { useEffect, useRef, useState } from 'react';
import { Link, useLocation } from 'react-router-dom';
// The logo without its empty margin; 444 px wide is enough for sharp screens.
import logo from '../assets/denra-logo.png?w=444&format=webp';
import LanguageSwitcher from './LanguageSwitcher';
import { useSeniorVisibility, seniorPath } from '../senioren/visibility';
import { useLanguage } from '../i18n/useLanguage';
import { useSiteContent } from '../content/SiteContentProvider';

const FILM_TONES: Record<string, 'clear' | 'open' | 'bare' | undefined> = {
  '/': 'clear', '/over-ons': 'open', '/contact': 'clear',
  '/badkamerrenovatie': 'bare', '/wc-renovatie': 'bare', '/binnenrenovatie': 'bare', '/badkamer-renovatie-kosten': 'bare',
};

export default function Header() {
  const location = useLocation();
  const { t } = useLanguage();
  const seniors = useSeniorVisibility();
  const { business } = useSiteContent();
  // Over the opening films the header is see-through until you scroll, then it turns to paper:
  // light text over the dark home film and the espresso wall on Contact, ink on a thin veil of paper
  // over the light shower film on the about page, ink on nothing at all over the plastered walls of the
  // service pages. On Contact the price button is an outline, so it
  // never outshouts the page's own ways in.
  const filmTone = FILM_TONES[location.pathname];
  const [scrolled, setScrolled] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);
  const [servicesOpen, setServicesOpen] = useState(false);
  const servicesRef = useRef<HTMLDivElement>(null);
  const headerRef = useRef<HTMLElement>(null);
  const burgerRef = useRef<HTMLButtonElement>(null);
  // A link to the page you are on changes nothing, so the menu closes on any tap of a link.
  const closeDrawer = () => setDrawerOpen(false);

  const services = [
    { label: t('studio.sBathroom'), path: '/badkamerrenovatie' },
    { label: t('studio.sToilet'), path: '/wc-renovatie' },
    ...(seniors ? [{ label: 'Seniorenbadkamers', path: seniorPath() }] : []),
    { label: t('nav.interior'), path: '/binnenrenovatie' },
    { label: t('studio.costs'), path: '/badkamer-renovatie-kosten' },
  ];
  const links = [
    { label: t('nav.projects'), path: '/projecten' },
    { label: t('nav.about'), path: '/over-ons' },
    { label: t('nav.contact'), path: '/contact' },
  ];

  useEffect(() => {
    // The shade that carries the menu over the film moves up with the page: the menu turns to paper
    // as soon as the page moves.
    const onScroll = () => setScrolled(window.scrollY > 1);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  useEffect(() => {
    setDrawerOpen(false);
    setServicesOpen(false);
  }, [location.pathname]);

  // The services menu closes on Escape, which hands focus back to its button, and on a click or focus outside it.
  useEffect(() => {
    if (!servicesOpen) return undefined;
    const close = (event: Event) => {
      if (event instanceof KeyboardEvent) {
        if (event.key !== 'Escape') return;
        if (servicesRef.current?.contains(document.activeElement)) servicesRef.current.querySelector('button')?.focus();
        setServicesOpen(false);
      } else if (!servicesRef.current?.contains(event.target as Node)) setServicesOpen(false);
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

  // The open menu covers the page: what lies beside the header and the menu stays out of reach
  // until it closes, and it closes by itself once the screen is wide enough for the full navigation.
  // Escape hands focus back to the menu button first, so it never falls to the page as the menu goes.
  useEffect(() => {
    if (!drawerOpen) return undefined;
    const original = document.body.style.overflow;
    const onKey = (event: KeyboardEvent) => {
      if (event.key !== 'Escape') return;
      burgerRef.current?.focus();
      setDrawerOpen(false);
    };
    const others = [...(headerRef.current?.parentElement?.children ?? [])].filter((element) => element !== headerRef.current && element.id !== 'st-drawer');
    const wide = window.matchMedia('(min-width: 1100px)');
    const onWide = () => { if (wide.matches) setDrawerOpen(false); };
    document.body.style.overflow = 'hidden';
    others.forEach((element) => element.setAttribute('inert', ''));
    window.addEventListener('keydown', onKey);
    wide.addEventListener('change', onWide);
    return () => {
      document.body.style.overflow = original;
      others.forEach((element) => element.removeAttribute('inert'));
      window.removeEventListener('keydown', onKey);
      wide.removeEventListener('change', onWide);
    };
  }, [drawerOpen]);

  const tone = filmTone && !scrolled && !drawerOpen ? filmTone : 'paper';
  const servicesActive = services.some((service) => service.path === location.pathname);

  return (
    <>
      {/* First stop for keyboard users: straight past the navigation. */}
      <a href="#main" className="sr-only focus:not-sr-only focus:fixed focus:left-4 focus:top-4 focus:z-[60] focus:bg-c-382d26 focus:px-5 focus:py-3 focus:text-sm focus:font-medium focus:text-c-f7f5f0">{t('site.skipToContent')}</a>
      <header ref={headerRef} className="st st-head" data-tone={tone} data-cta={location.pathname === '/contact' ? 'outline' : undefined}>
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
              ref={burgerRef}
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
            <Link to="/" className="st-drawer-link" onClick={closeDrawer}>{t('nav.home')}</Link>
            <Link to="/projecten" className="st-drawer-link" onClick={closeDrawer}>{t('nav.projects')}</Link>
            <div className="border-b border-c-272521/15 py-4">
              <span className="st-label">{t('studio.navServicesMenu')}</span>
              <ul className="mt-2">
                {services.map((service) => (
                  <li key={service.path}><Link to={service.path} className="flex min-h-11 items-center text-[17px]" onClick={closeDrawer}>{service.label}</Link></li>
                ))}
              </ul>
            </div>
            <Link to="/ervaringen" className="st-drawer-link" onClick={closeDrawer}>{t('nav.reviews')}</Link>
            <Link to="/over-ons" className="st-drawer-link" onClick={closeDrawer}>{t('nav.about')}</Link>
            <Link to="/contact" className="st-drawer-link" onClick={closeDrawer}>{t('nav.contact')}</Link>
            <div className="mt-auto flex flex-col gap-3 pt-10">
              <Link to="/configurator" className="st-btn w-full justify-between" onClick={closeDrawer}>{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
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
