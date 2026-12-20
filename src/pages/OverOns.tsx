import { Link } from 'react-router-dom';
import Header from '../components/Header';
import Footer from '../components/Footer';
import WhatsAppButton from '../components/WhatsAppButton';
import HomeContact from '../components/home/HomeContact';
import { useScrollMotion } from '../components/home/useScrollMotion';
import { AboutStory, FilmOpening } from '../components/about/AboutFilm';
import { MaterialStack, PlanDrawing } from '../components/about/AboutStudies';
import { useAboutStudy } from '../components/about/useAboutStudy';
import { useLanguage } from '../i18n/useLanguage';
import { fill } from '../i18n/format';
import { averageRating } from '../data/reviews';
import { usePublishedReviews } from '../hooks/usePublishedReviews';
import { formatNumber } from '../lib/calculator';

// Who Denra is: the shower film opens the page and closes around the statement, a short
// intro with three figures, then one film that walks into a finished bathroom while the
// story of how Denra works, and what it promises, is told beside it.
export default function OverOns() {
  const { t, language } = useLanguage();
  const reviews = usePublishedReviews(language);
  const rating = averageRating(reviews);
  const study = useAboutStudy();
  useScrollMotion(`over-ons-${study ?? ''}`);

  const valueTitles = t('aboutPage.values').split('|');
  const valueDescriptions = t('aboutPage.valueDescriptions').split('|');
  const facts = [
    { value: t('aboutPage.experienceValue').replace(/\s.*$/, ''), label: t('studio.factYears') },
    { value: t('aboutPage.customersValue'), label: t('studio.factCustomers') },
    ...(rating === null ? [] : [{ value: `${formatNumber(rating, language, 1)} / 5`, label: fill(t('studio.factRating'), { count: reviews.length }) }]),
  ];
  const why = { label: t('aboutPage.whyLabel'), title: t('aboutPage.whyTitle'), text: t('aboutPage.whyDescription') };
  const values = valueTitles.map((title, index) => ({ title, text: valueDescriptions[index] }));
  const promise = { label: t('aboutPage.promiseLabel'), title: t('aboutPage.promiseTitle'), promises: t('aboutPage.promises').split('|'), cta: t('aboutPage.startProject') };

  return (
    <div className="st" data-about={study ?? undefined}>
      <Header />
      <main id="main" tabIndex={-1} className="pt-[var(--header-height)]">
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
        {study === 'a' ? (
          <MaterialStack why={why} values={values} promise={promise} />
        ) : study === 'b' ? (
          <>
            <PlanDrawing />
            <section className="st-sec" aria-labelledby="waarom-heading">
              <div className="st-wrap st-grid gap-y-8">
                <p className="st-label col-span-12 md:col-span-3 md:pt-3">{why.label}</p>
                <div className="col-span-12 md:col-span-9 lg:col-span-7">
                  <h2 id="waarom-heading" className="st-h2">{why.title}</h2>
                  <p className="st-text mt-6 max-w-[34rem]">{why.text}</p>
                </div>
                <ul className="st-values col-span-12 mt-6 md:col-start-4 md:col-span-9">
                  {values.map((value) => (
                    <li key={value.title}>
                      <h3 className="st-serif">{value.title}</h3>
                      <p className="st-small mt-3">{value.text}</p>
                    </li>
                  ))}
                </ul>
              </div>
            </section>
            <section className="st-sec bg-c-eae6de" aria-labelledby="belofte-heading">
              <div className="st-wrap st-grid gap-y-10">
                <div className="col-span-12 md:col-span-5">
                  <p className="st-label">{promise.label}</p>
                  <h2 id="belofte-heading" className="st-h2 mt-6 max-w-[11em]">{promise.title}</h2>
                </div>
                <ul className="st-promises col-span-12 md:col-start-7 md:col-span-6 md:pt-2">
                  {promise.promises.map((item) => <li key={item} className="st-serif">{item}</li>)}
                </ul>
              </div>
            </section>
          </>
        ) : (
          <AboutStory why={why} values={values} promise={promise} />
        )}
        <section className="st-sec" aria-label={t('aboutPage.promiseLabel')}>
          <div className="st-wrap st-grid">
            <p className="st-text col-span-12 md:col-start-4 md:col-span-5">{t('aboutPage.promiseDescription')}</p>
            <div className="col-span-12 mt-8 flex flex-wrap items-center gap-x-10 gap-y-5 md:col-start-4 md:col-span-9">
              <Link to="/projecten" className="st-link text-[14px]">{t('aboutPage.viewProjects')} <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </section>
        <HomeContact />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
