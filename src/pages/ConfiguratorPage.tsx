import React from 'react';
import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import PriceOverview from '../components/PriceOverview';
import FaqList from '../components/FaqList';
import Configurator from '../components/Configurator';
import WhatsAppButton from '../components/WhatsAppButton';
import { sitePhotos } from '../data/sitePhotos';
import { pagePhotoAlt, usePagePhoto } from '../content/pagePhotos';
import { useLanguage } from '../i18n/useLanguage';
import { altForSrc } from '../content/photoAlt';

export default function ConfiguratorPage() {
  const { t, language } = useLanguage();
  const heroPhoto = usePagePhoto('calculatorHero');
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="pt-[var(--header-height)]">
        {/* The page opens straight on the calculator; the explanation follows below it. */}
        <Configurator title="h1" />
        <section className="st st-sec" aria-labelledby="calculator-how-title">
          <div className="st-wrap st-grid items-start gap-y-12">
            <div className="col-span-12 lg:col-span-5">
              <p className="st-label">{t('studio.cfgLabel')}</p>
              <h2 id="calculator-how-title" className="st-h2 mt-6 max-w-[14em]">{t('studio.cfgTitle')}</h2>
              <p className="st-text mt-6 max-w-[28rem]">{t('configuratorPage.description')}</p>
              <ol className="st-calc-steps mt-10 max-w-[28rem]">
                {[
                  { title: t('configuratorPage.chooseRoom'), desc: t('configuratorPage.chooseRoomDescription') },
                  { title: t('configuratorPage.enterDimensions'), desc: t('configuratorPage.enterDimensionsDescription') },
                  { title: t('configuratorPage.selectOptions'), desc: t('configuratorPage.selectOptionsDescription') },
                ].map((item) => (
                  <li key={item.title}>
                    <span>
                      <span className="block font-medium">{item.title}</span>
                      <span className="st-small block">{item.desc}</span>
                    </span>
                  </li>
                ))}
              </ol>
              <Link to="/badkamer-renovatie-kosten" className="st-link mt-10 text-[14px]">{t('configuratorPage.costLink')} <span aria-hidden="true">↗</span></Link>
            </div>
            <figure className="col-span-12 lg:col-span-6 lg:col-start-7">
              <img
                src={heroPhoto?.image.src ?? sitePhotos[0]}
                srcSet={heroPhoto?.image.srcSet}
                sizes="(min-width: 1024px) 45vw, 100vw"
                alt={heroPhoto ? pagePhotoAlt(heroPhoto, language) : altForSrc(sitePhotos[0], language) ?? t('marketing.heroTitle')}
                width={800}
                height={600}
                loading="lazy"
                decoding="async"
                className="aspect-[4/3] w-full object-cover"
              />
            </figure>
          </div>
        </section>
        <PriceOverview roomTypes={['badkamer', 'wc']} id="calculator-prijzen" />
        <FaqList pages={['algemeen']} id="calculator-faq" />
      </main>
      <Footer />
      <WhatsAppButton />
    </>
  );
}