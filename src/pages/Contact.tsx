import React, { useEffect, useState } from 'react';
import { useSearchParams } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import FaqList from '../components/FaqList';
import HomeAreas from '../components/home/HomeAreas';
import { useScrollMotion } from '../components/home/useScrollMotion';
import ContactForm from '../components/ContactForm';
import WhatsAppButton from '../components/WhatsAppButton';
import { loadQuoteConfiguration, saveQuoteConfiguration, type QuoteConfiguration } from '../types/quote';
import { useStartedOnClient } from '../lib/hydration';
import { useSiteContent } from '../content/SiteContentProvider';
import { useLanguage } from '../i18n/useLanguage';

export default function Contact() {
  const { t, language } = useLanguage();
  // First page load: show the prerendered content at once and pick up a
  // saved quote right after; on later visits animate and read it directly.
  const animateIn = useStartedOnClient();
  const { business } = useSiteContent();
  const [searchParams] = useSearchParams();
  useScrollMotion('contact');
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
  const rows: { label: string; value: string; href?: string; external?: boolean }[] = [
    { label: t('studio.contactPhone'), value: business.phoneDisplay, href: `tel:${business.phoneLink}` },
    { label: t('studio.contactWhatsapp'), value: t('studio.contactWhatsappValue'), href: `https://wa.me/${business.whatsappNumber}`, external: true },
    { label: t('studio.contactEmail'), value: business.email, href: `mailto:${business.email}` },
    { label: t('home.businessAddress'), value: language === 'en' ? business.addressEn || business.addressNl : business.addressNl },
    { label: t('home.available'), value: language === 'en' ? business.hoursEn || business.hoursNl : business.hoursNl },
  ];

  return (
    <div className="st">
      <Header />
      <main id="main" tabIndex={-1} className="pt-[var(--header-height)]">
        <section className="st-sec st-page-head" aria-labelledby="contact-title">
          <div className="st-wrap st-grid gap-y-14">
            <div className="col-span-12 lg:col-span-5">
              <p className="st-label">{t('home.contactUs')}</p>
              <h1 id="contact-title" className="st-page-title mt-6">{t('home.getAcquainted')}</h1>
              <p className="st-text mt-8 max-w-[26rem]">{t('home.contactDescription')}</p>
              <ul className="st-contact-list mt-12">
                {rows.map((row) => {
                  const inner = (
                    <>
                      <span className="st-label">{row.label}</span>
                      <span className="st-serif st-nums">{row.value}</span>
                      {row.href ? <span className="st-arrow" aria-hidden="true">↗</span> : <span />}
                    </>
                  );
                  return (
                    <li key={row.label}>
                      {row.href
                        ? <a href={row.href} {...(row.external ? { target: '_blank', rel: 'noopener noreferrer' } : {})}>{inner}</a>
                        : <div className="st-contact-row">{inner}</div>}
                    </li>
                  );
                })}
              </ul>
            </div>

            <div className="st-form col-span-12 lg:col-span-6 lg:col-start-7">
              <h2 className="st-h2 !text-[clamp(1.9rem,2.6vw,2.6rem)]">{t('home.sendMessage')}</h2>
              <p className="st-small mt-3">{t('home.contactWithin24')}</p>
              <div className="mt-10">
                <ContactForm quote={quote} onRemoveQuote={removeQuote} defaultService={searchParams.get('dienst') ?? ''} />
              </div>
            </div>
          </div>
        </section>
        <FaqList pages={['algemeen']} id="contact-faq" studio />
        <HomeAreas />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
