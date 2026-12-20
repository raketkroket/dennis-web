import React, { useEffect, useRef, useState } from 'react';
import { Link, useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import ContactForm from '../components/ContactForm';
import ContactKnow from '../components/contact/ContactKnow';
import WhatsAppButton from '../components/WhatsAppButton';
import { useScrollMotion } from '../components/home/useScrollMotion';
import { useProjectText } from '../components/projects/useProjectText';
import { loadQuoteConfiguration, saveQuoteConfiguration, type QuoteConfiguration } from '../types/quote';
import { useStartedOnClient } from '../lib/hydration';
import { useSiteContent } from '../content/SiteContentProvider';
import { useLanguage } from '../i18n/useLanguage';
// A finished Denra bathroom, colour-corrected to neutral (no warm cast); the project it shows.
import room from '../assets/contact/badkamer-amsterdam-west.jpg?w=640;860;1086&format=webp&as=picture';
import windowLight from '../assets/light/window-light.png?w=1600&format=webp';

const ROOM_PROJECT = 'badkamer-amsterdam-west-48';

// As the page starts to scroll, the letter lifts off the floor: it rises a little, its long shadow
// grows and the photograph drifts inside its frame, all following one value that runs from 0 at the
// top to 1 after 60% of a screen. The CSS holds the resting state (--lift: 0), so the prerendered page
// and the running page look the same, and with reduced motion it holds everything still at 1. While
// scrolling, the three moving parts get their transform and opacity directly: changing one inherited
// value on the whole opening would restyle every element in it on every frame.
function useLift(ref: React.RefObject<HTMLElement | null>) {
  useEffect(() => {
    const hero = ref.current;
    if (!hero || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const plate = hero.querySelector<HTMLElement>('.ct-plate');
    const photo = hero.querySelector<HTMLElement>('.ct-frame img');
    const shadow = hero.querySelector<HTMLElement>('.ct-plate-shadow');
    // the same query as the phone and tablet rules for .ct-plate in styles.css, so the two never disagree
    const narrow = window.matchMedia('(max-width: 1023.98px)');
    let y = window.scrollY;
    let height = window.innerHeight;
    let frame = 0;
    // The same movement as the CSS rest state of .ct-plate, .ct-frame img and .ct-plate-shadow.
    const update = () => {
      frame = 0;
      const lift = Math.min(1, Math.max(0, y / (height * 0.6)));
      if (plate) plate.style.transform = `translate3d(0, ${((1 - lift) * (narrow.matches ? 24 : 40)).toFixed(2)}px, 0)`;
      if (photo) photo.style.transform = `translate3d(0, ${((lift - 0.5) * 4).toFixed(3)}%, 0) scale(1.05)`;
      if (shadow) shadow.style.opacity = (0.3 + lift * 0.7).toFixed(3);
    };
    const onScroll = () => {
      y = window.scrollY;
      if (!frame) frame = requestAnimationFrame(update);
    };
    const onResize = () => {
      height = window.innerHeight;
      onScroll();
    };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      cancelAnimationFrame(frame);
      plate?.style.removeProperty('transform');
      photo?.style.removeProperty('transform');
      shadow?.style.removeProperty('opacity');
    };
  }, [ref]);
}

export default function Contact() {
  const { t, language } = useLanguage();
  // First page load: show the prerendered content at once, without an entrance, and pick up a
  // saved quote right after; on later visits within the site animate and read it directly.
  const animateIn = useStartedOnClient();
  const rise = (step = '') => (animateIn ? ` st-rise${step}` : '');
  const { business, projects } = useSiteContent();
  const { title } = useProjectText();
  const [searchParams] = useSearchParams();
  const hero = useRef<HTMLElement>(null);
  useScrollMotion('contact', { rise: false });
  useLift(hero);
  // The calculator keeps the chosen configuration in session storage until it is sent or removed.
  // On a prerendered page the quote is picked up right after the first render.
  const [quote, setQuote] = useState<QuoteConfiguration | null>(() => (animateIn ? loadQuoteConfiguration() : null));
  const [restoreQuote] = useState(!animateIn);
  useEffect(() => {
    if (restoreQuote) setQuote(loadQuoteConfiguration());
  }, [restoreQuote]);
  const removeQuote = () => {
    saveQuoteConfiguration(null);
    setQuote(null);
  };
  const project = projects.find((item) => item.slug === ROOM_PROJECT);

  return (
    <div className="st" style={{ '--st-light': `url(${windowLight})` } as React.CSSProperties}>
      <Header />
      <main id="main" tabIndex={-1}>
        <section ref={hero} className="ct-hero" aria-labelledby="contact-title">
          <div className="st-wrap ct-hero-grid">
            <div className="ct-intro">
              <h1 id="contact-title" className={`ct-title${rise()}`}>{t('home.getAcquainted')}</h1>
              <p className={`ct-lead${rise('-2')}`}>{t('home.contactDescription')}</p>
              <div className={`ct-actions${rise('-3')}`}>
                <a className="ct-call" href={`tel:${business.phoneLink}`}>{t('studio.callUs')} <b>{business.phoneDisplay}</b></a>
                <a className="ct-wa" href={`https://wa.me/${business.whatsappNumber}`} target="_blank" rel="noopener noreferrer">
                  {t('studio.contactWhatsapp')} <span>{t('studio.contactWhatsappValue')}</span> <span className="st-arrow" aria-hidden="true">↗</span>
                </a>
              </div>
              <dl className={`ct-info${rise('-3')}`}>
                <div><dt>{t('home.available')}</dt><dd>{language === 'en' ? business.hoursEn || business.hoursNl : business.hoursNl}</dd></div>
                <div><dt>{t('studio.contactEmail')}</dt><dd><a className="st-link" href={`mailto:${business.email}`}>{business.email}</a></dd></div>
                <div><dt>{t('home.businessAddress')}</dt><dd>{language === 'en' ? business.addressEn || business.addressNl : business.addressNl}</dd></div>
              </dl>
            </div>

            <figure className="ct-photo">
              <div className="ct-frame">
                <img src={room.img.src} srcSet={Object.values(room.sources)[0]} sizes="(min-width: 1024px) 50vw, 100vw" alt={t('studio.contactPhotoAlt')} width={1086} height={1448} decoding="async" />
              </div>
              {project && (
                <figcaption>
                  <Link className="ct-cap" to={`/projecten?project=${project.slug}`}>
                    <span className="ct-cap-title">{title(project)}</span>
                    <span className="ct-cap-meta">{t('studio.viewProject')} <span className="st-arrow" aria-hidden="true">↗</span></span>
                  </Link>
                </figcaption>
              )}
            </figure>

            <section className="ct-plate" aria-labelledby="contact-form-title">
              <span className="ct-plate-shadow" aria-hidden="true" />
              <h2 id="contact-form-title" className="ct-plate-title">{t('home.sendMessage')}</h2>
              <div className="ct-plate-form">
                <ContactForm quote={quote} onRemoveQuote={removeQuote} defaultService={searchParams.get('dienst') ?? ''} submitNote={t('home.contactWithin24')} />
              </div>
            </section>
          </div>
        </section>
        <ContactKnow />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
