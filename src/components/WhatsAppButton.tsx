import React, { useEffect, useState } from 'react';
import { useLocation } from 'react-router-dom';
import { useLanguage } from '../i18n/useLanguage';
import { useSiteContent } from '../content/SiteContentProvider';

export default function WhatsAppButton() {
  const { t } = useLanguage();
  const { business } = useSiteContent();
  const { pathname } = useLocation();
  // On the home page it waits until the film is scrolled past, so the hero stays clear. On Contact it
  // waits until the opening (with its own WhatsApp button) and the form are behind you, so it never
  // sits on top of a field.
  const waits = pathname === '/' || pathname === '/contact';
  const [overFilm, setOverFilm] = useState(waits);

  useEffect(() => {
    if (!waits) {
      setOverFilm(false);
      return undefined;
    }
    const onScroll = () => {
      const opening = pathname === '/contact' ? document.querySelector('.ct-hero') : null;
      setOverFilm(opening ? opening.getBoundingClientRect().bottom > window.innerHeight * 0.6 : window.scrollY < window.innerHeight * 0.6);
    };
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, [waits, pathname]);

  return (
    <a
      href={`https://wa.me/${business.whatsappNumber}`}
      target="_blank"
      rel="noopener noreferrer"
      aria-label={t('home.whatsappChat')}
      className="st-wa"
      data-hidden={overFilm}
      // The calculator has its own bar along the bottom: the button sits above it, and on phones it gives way.
      data-lifted={pathname === '/configurator'}
      tabIndex={overFilm ? -1 : undefined}
    >
      <svg width="22" height="22" viewBox="0 0 24 24" aria-hidden="true" fill="none" stroke="currentColor" strokeWidth="1.3">
        <path d="M3.5 20.5l1.3-4.2A8.5 8.5 0 1 1 8 19.4z" strokeLinejoin="round" />
        <path d="M9 8.6c.3 2.9 2.5 5.4 5.6 6.2l1.3-1.3-1.9-1-.9.8c-1-.5-2-1.5-2.5-2.5l.8-.9-1-1.9z" fill="currentColor" stroke="none" />
      </svg>
    </a>
  );
}
