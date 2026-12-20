import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppButton from '../components/WhatsAppButton';
import HomeContact from '../components/home/HomeContact';
import { useScrollMotion } from '../components/home/useScrollMotion';
import { FilmOpening } from '../components/about/AboutFilm';
import { PlanDrawing } from '../components/about/PlanDrawing';
import { useLanguage } from '../i18n/useLanguage';
import { fill } from '../i18n/format';
import { averageRating } from '../data/reviews';
import { usePublishedReviews } from '../hooks/usePublishedReviews';
import { formatNumber } from '../lib/calculator';

// Who Denra is: the shower film opens the page under a clear header and closes around the
// statement, a short intro with three figures, then a floor plan that draws itself through the
// way of working and turns into the finished bathroom, the values, and the promise.
export default function OverOns() {
  const { t, language } = useLanguage();
  const reviews = usePublishedReviews(language);
  const rating = averageRating(reviews);
  useScrollMotion('over-ons');

  const valueTitles = t('aboutPage.values').split('|');
  const valueDescriptions = t('aboutPage.valueDescriptions').split('|');
  const facts = [
    { value: t('aboutPage.experienceValue').replace(/\s.*$/, ''), label: t('studio.factYears') },
    { value: t('aboutPage.customersValue'), label: t('studio.factCustomers') },
    ...(rating === null ? [] : [{ value: `${formatNumber(rating, language, 1)} / 5`, label: fill(t('studio.factRating'), { count: reviews.length }) }]),
    // the admin saves a figure left empty as a space, which means: hide it
  ].filter((fact) => fact.value.trim());

  return (
    <div className="st">
      <Header />
      <main id="main" tabIndex={-1}>
        <FilmOpening
          head={{
            label: t('aboutPage.label'),
            title: t('aboutPage.title').split('|').join(' '),
            description: t('aboutPage.description'),
            consultation: t('aboutPage.consultation'),
            viewProjects: t('aboutPage.viewProjects'),
          }}
        />
        <section className="st-sec" aria-label={t('aboutPage.heroAria')}>
          <div className="st-wrap st-grid gap-y-8">
            <p className="st-text col-span-12 md:col-start-4 md:col-span-4">{t('aboutPage.intro')}</p>
            <blockquote className="st-quote col-span-12 md:col-start-9 md:col-span-4">{t('aboutPage.quote')}</blockquote>
          </div>
          <div className="st-wrap st-grid mt-16 md:mt-24">
            <dl className="st-facts col-span-12 md:col-start-4 md:col-span-9" aria-label={t('studio.factsLabel')}>
              {facts.map((fact) => (
                <div key={fact.label}>
                  <dt>{fact.label}</dt>
                  <dd>{fact.value}</dd>
                </div>
              ))}
            </dl>
          </div>
        </section>
        <PlanDrawing />
        <section className="st-sec" aria-labelledby="waarom-heading">
          <div className="st-wrap st-grid gap-y-8">
            <p className="st-label col-span-12 md:col-span-3 md:pt-3">{t('aboutPage.whyLabel')}</p>
            <div className="col-span-12 md:col-span-9 lg:col-span-7">
              <h2 id="waarom-heading" className="st-h2">{t('aboutPage.whyTitle')}</h2>
              <p className="st-text mt-6 max-w-[34rem]">{t('aboutPage.whyDescription')}</p>
            </div>
            <ul className="st-values col-span-12 mt-6 md:col-start-4 md:col-span-9">
              {valueTitles.map((title, index) => (
                <li key={title}>
                  <h3 className="st-serif">{title}</h3>
                  <p className="st-small mt-3">{valueDescriptions[index]}</p>
                </li>
              ))}
            </ul>
          </div>
        </section>
        <section className="st-sec bg-c-eae6de" aria-labelledby="belofte-heading">
          <div className="st-wrap st-grid gap-y-10">
            <div className="col-span-12 md:col-span-5">
              <p className="st-label">{t('aboutPage.promiseLabel')}</p>
              <h2 id="belofte-heading" className="st-h2 mt-6 max-w-[11em]">{t('aboutPage.promiseTitle')}</h2>
              <p className="st-text mt-6 max-w-[28rem]">{t('aboutPage.promiseDescription')}</p>
              <div className="mt-9 flex flex-wrap items-center gap-x-10 gap-y-5">
                <Link to="/contact" className="st-btn">{t('aboutPage.startProject')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
                <Link to="/projecten" className="st-link text-[14px]">{t('aboutPage.viewProjects')} <span aria-hidden="true">↗</span></Link>
              </div>
            </div>
            <ul className="st-promises col-span-12 md:col-start-7 md:col-span-6 md:pt-2">
              {t('aboutPage.promises').split('|').map((item) => <li key={item} className="st-serif">{item}</li>)}
            </ul>
          </div>
        </section>
        <HomeContact />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
