import { useEffect, useState } from 'react';
import { Link, useLocation, useParams } from 'react-router-dom';
import { ArrowUpRight, MessageCircle, Phone } from 'lucide-react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import { useSiteContent } from '../content/SiteContentProvider';
import { photoLibrary } from '../content/photoLibrary';
import { photoAlt } from '../content/photoAlt';
import { seniorPath, useSeniorVisibility } from './visibility';
import { seniorTopics } from './topics';
import { configSchema, type SeniorConfig } from './model';
import Calculator from './Calculator';
import NotFound from '../pages/NotFound';
import './public.css';

const euro = new Intl.NumberFormat('nl-NL', { style: 'currency', currency: 'EUR', minimumFractionDigits: 0 });
const heroByTopic: Record<string, string> = {
  renovatie: 'badkamer-7',
  'in-1-of-2-dagen': 'badkamer-66',
  'bad-vervangen-door-douche': 'badkamer-88',
  luxe: 'badkamer-1',
  kosten: 'badkamer-7',
  'lage-douchebakken': 'badkamer-66',
};

function Gallery({ config }: { config: SeniorConfig }) {
  const layouts = config.gallery.filter((item) => item.images.some(Boolean));
  const [picked, setPicked] = useState('');
  const [angle, setAngle] = useState(0);
  const design = layouts.find((item) => item.id === picked) ?? layouts[0];
  if (!design) return null;
  const images = design.images.filter(Boolean);
  const selected = images[angle] ?? images[0];
  return (
    <section aria-label="Ontwerpimpressies" className="sr-gallery">
      <div>
        <p className="sr-kicker">Ontwerpimpressies</p>
        <h2 className="st-h2 mt-3">Welke stijl past bij u?</h2>
        <p className="mt-4 mb-6">Kies een ontwerp om de ruimte van verschillende kanten te bekijken.</p>
        {layouts.map(({ id, name }) => (
          <button
            key={id}
            type="button"
            className="sr-list-item"
            aria-pressed={id === design.id}
            onClick={() => {
              setPicked(id);
              setAngle(0);
            }}
          >
            {name}
            <span aria-hidden>↗</span>
          </button>
        ))}
      </div>
      <figure>
        <img
          className="sr-image"
          loading="lazy"
          decoding="async"
          alt={'Ontwerpimpressie ' + design.name + ', aanzicht ' + (angle + 1)}
          src={photoLibrary[selected]?.src ?? selected}
          srcSet={photoLibrary[selected]?.srcSet}
          sizes="(min-width:900px) 57vw, 95vw"
        />
        <figcaption className="my-3">Ontwerpimpressie · {design.name}</figcaption>
        <div className="grid grid-cols-4 gap-3">
          {images.map((image, index) => (
            <button
              type="button"
              key={index}
              aria-label={'Bekijk aanzicht ' + (index + 1)}
              aria-pressed={angle === index}
              onClick={() => setAngle(index)}
            >
              <img
                alt=""
                loading="lazy"
                src={photoLibrary[image]?.src ?? image}
                srcSet={photoLibrary[image]?.srcSet}
                sizes="135px"
                className="aspect-[4/3] min-h-12 w-full object-cover"
              />
            </button>
          ))}
        </div>
      </figure>
    </section>
  );
}

type State = { config: SeniorConfig; revision: number };
export function SeniorContent({
  config,
  revision,
  slug,
  preview = false,
  onNavigate,
}: {
  config?: SeniorConfig;
  revision?: number;
  slug: string;
  preview?: boolean;
  onNavigate?: (slug: string) => void;
}) {
  const { business } = useSiteContent();
  const topics = seniorTopics.map((t) => ({ ...t, ...config?.pageCopy?.[t.slug || 'home'] }));
  const topic = topics.find((t) => t.slug === slug);
  if (!topic) return <NotFound />;
  const isCalculator = slug === 'samenstellen';
  const hero = heroByTopic[slug] ?? 'badkamer-48';
  const link = (to: string, label: string, cls = 'sr-list-item') => {
    const children = (
      <>
        {label}
        <ArrowUpRight aria-hidden="true" size={20} />
      </>
    );
    return preview ? (
      <button type="button" key={to} className={cls} onClick={() => onNavigate?.(to)}>
        {children}
      </button>
    ) : (
      <Link to={seniorPath(to)} key={to} className={cls}>
        {children}
      </Link>
    );
  };
  return (
    <div className="st sr-service" lang="nl">
      <div className="st-wrap">
        <div className={isCalculator ? 'sr-intro sr-calctop' : 'sr-intro'}>
          <div>
            {slug ? (
              link('', 'Seniorenbadkamers', 'sr-kicker sr-back')
            ) : (
              <p className="sr-kicker">DENRA · Seniorenbadkamers</p>
            )}
            <h1 className="st-serif">{topic.heading}</h1>
            <p>{topic.body}</p>
            {!isCalculator && (
              <div className="mt-7 flex flex-wrap items-center gap-x-6 gap-y-3">
                {link('samenstellen', 'Bereken uw prijs', 'st-btn')}
                {link(
                  'kosten' === slug ? 'renovatie' : 'kosten',
                  slug === 'kosten' ? 'Bekijk renovaties' : 'Bekijk de kosten',
                  'sr-textlink',
                )}
              </div>
            )}
          </div>
          {!isCalculator && (
            <img
              className="sr-hero"
              alt={photoAlt[hero].nl}
              src={photoLibrary[hero].src}
              srcSet={photoLibrary[hero].srcSet}
              width={photoLibrary[hero].width}
              height={photoLibrary[hero].height}
              sizes="(min-width: 900px) 44vw, 95vw"
              fetchPriority="high"
            />
          )}
        </div>
        {config && isCalculator && <Calculator config={config} preview={preview} revision={revision} />}
        {config && (!slug || slug === 'kosten') && (
          <section className="sr-packages" aria-label="Pakketten vergelijken">
            <h2 className="st-h2">{config.intro}</h2>
            <p className="mt-4 max-w-prose">{config.description}</p>
            <div className="sr-trio">
              {config.packages.map((pkg) => (
                <article key={pkg.id}>
                  <h3 className="sr-kicker">{pkg.name}</h3>
                  <p className="st-serif my-4 text-4xl">
                    {pkg.price === null ? 'Op aanvraag' : 'Vanaf ' + euro.format(pkg.price)}
                  </p>
                  <p>{pkg.description}</p>
                  <p className="mt-4 font-medium">{pkg.duration || config.duration}</p>
                </article>
              ))}
            </div>
            <p>
              Vanafprijzen inclusief btw en montage.{' '}
              {config.discountPercent > 0 && (
                <strong>
                  {config.promoLabel || 'Actie'} · {config.discountPercent}% korting bij de berekening.
                </strong>
              )}
            </p>
            <div className="mt-6">{link('samenstellen', 'Stel uw badkamer samen', 'st-btn')}</div>
          </section>
        )}
        {config && (!slug || slug === 'luxe') && <Gallery config={config} />}
        <section className="sr-more">
          <div>
            <p className="sr-kicker">Persoonlijk advies</p>
            <h2 className="st-h2 mt-4">{topic.question}</h2>
            <p className="my-5">{topic.answer}</p>
            <div className="flex flex-wrap gap-x-6">
              <a className="sr-textlink" href={'tel:' + business.phoneLink}>
                <Phone size={18} aria-hidden /> {business.phoneDisplay}
              </a>
              <a className="sr-textlink" href={'https://wa.me/' + business.whatsappNumber}>
                <MessageCircle size={19} aria-hidden /> WhatsApp
              </a>
            </div>
            {!isCalculator && <div className="mt-5">{link('samenstellen', 'Vraag een offerte aan', 'st-btn')}</div>}
          </div>
          <nav aria-label="Meer over seniorenbadkamers">
            <h2 className="sr-kicker mb-5">Verder lezen</h2>
            {topics.filter((t) => t.slug !== slug).map((t) => link(t.slug, t.name))}
          </nav>
        </section>
      </div>
    </div>
  );
}

export default function PublicPage() {
  const { slug = '' } = useParams();
  const { pathname } = useLocation();
  const visible = useSeniorVisibility();
  const [data, setData] = useState<State | null>();
  const [error, setError] = useState(false);
  const known = seniorTopics.some((t) => t.slug === slug);
  useEffect(() => {
    const controller = new AbortController();
    fetch('/api/senioren', { cache: 'no-store', signal: controller.signal })
      .then(async (r) => {
        if (!r.ok) throw Error();
        return r.json();
      })
      .then((payload) =>
        setData(payload.config ? { config: configSchema.parse(payload.config), revision: payload.revision } : null),
      )
      .catch(() => {
        if (!controller.signal.aborted) setError(true);
      });
    return () => controller.abort();
  }, []);
  const show = known && !error && !!(data || (visible && data === undefined));
  useEffect(() => {
    const indexable = show && data != null;
    document
      .querySelector('meta[name="robots"]')
      ?.setAttribute('content', indexable ? 'index, follow' : 'noindex, follow');
    if (!document.querySelector('link[rel="canonical"]') && indexable) {
      const tag = document.createElement('link');
      tag.rel = 'canonical';
      tag.href = 'https://denrabadkamers.nl' + seniorPath(slug);
      document.head.appendChild(tag);
    }
  }, [show, slug, pathname, data]);
  if (!known || (data === null && !error)) return <NotFound />;
  return (
    <>
      <Header />
      <main id="main" tabIndex={-1} className="pt-[var(--header-height)]">
        {error ? (
          <div className="st st-wrap st-sec">
            <p>Het laden is niet gelukt. Probeer het opnieuw of neem contact op.</p>
            <Link className="st-btn mt-6" to="/contact">
              Contact
            </Link>
          </div>
        ) : show ? (
          <SeniorContent slug={slug} config={data?.config} revision={data?.revision} />
        ) : (
          <p role="status" className="st st-wrap st-sec">
            Een moment geduld…
          </p>
        )}
      </main>
      <Footer />
    </>
  );
}
