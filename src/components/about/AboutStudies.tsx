import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import layer0 from '../../assets/opbouw/laag-0.webp';
import layer1 from '../../assets/opbouw/laag-1.webp';
import layer2 from '../../assets/opbouw/laag-2.webp';
import layer3 from '../../assets/opbouw/laag-3.webp';

// Three studies for the about page, shown with ?study=a, b or c. Temporary: once one is
// chosen it becomes the page and the others go.

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// How far the visitor has scrolled through a tall section whose stage sticks to the screen:
// 0 when its top reaches the top of the screen, 1 when its bottom reaches the bottom.
// Written to --p on the section; `onProgress` gets the same number.
function useStickyProgress(ref: React.RefObject<HTMLElement | null>, onProgress?: (progress: number) => void) {
  const callback = useRef(onProgress);
  callback.current = onProgress;
  useEffect(() => {
    const element = ref.current;
    if (!element) return undefined;
    if (reduced()) {
      element.style.setProperty('--p', '1');
      element.dataset.still = '';
      callback.current?.(1);
      return undefined;
    }
    let frame = 0;
    const update = () => {
      frame = 0;
      const box = element.getBoundingClientRect();
      const span = box.height - window.innerHeight;
      const progress = span > 0 ? Math.min(1, Math.max(0, -box.top / span)) : 0;
      element.style.setProperty('--p', progress.toFixed(4));
      callback.current?.(progress);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [ref]);
}

function AutoFilm({ src, poster, label, className }: { src: string; poster: string; label: string; className?: string }) {
  const ref = useRef<HTMLVideoElement>(null);
  useEffect(() => {
    const video = ref.current;
    if (!video) return;
    if (reduced()) video.pause();
    else void video.play().catch(() => undefined);
  }, []);
  return <video ref={ref} className={className} src={src} poster={poster} muted loop playsInline preload="metadata" aria-label={label} />;
}

type Head = { label: string; title: string; description: string; consultation: string; viewProjects: string };

// Study A, first screen: the shower film fills the screen, then closes into a tall window
// on the right while the statement comes in beside it.
export function FilmOpening({ head }: { head: Head }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  useStickyProgress(ref);
  return (
    <section ref={ref} className="ab-film" aria-labelledby="about-title">
      <div className="ab-film-stage">
        <div className="ab-film-frame">
          <AutoFilm src="/media/over-ons/douche.mp4" poster="/media/over-ons/douche.jpg" label={t('studio.aboutFilmAria')} />
        </div>
        <p className="ab-film-cue" aria-hidden="true"><span>{head.label}</span><span>{t('studio.aboutScroll')}</span></p>
        <div className="ab-film-text st-wrap st-grid">
          <div className="col-span-12 md:col-span-6 lg:col-span-6">
            <p className="st-label">{head.label}</p>
            <h1 id="about-title" className="st-page-title mt-6">{head.title}</h1>
            <p className="st-text mt-8 max-w-[30rem]">{head.description}</p>
            <div className="mt-9 flex flex-wrap items-center gap-x-10 gap-y-5">
              <Link to="/contact" className="st-btn">{head.consultation} <span className="st-arrow" aria-hidden="true">↗</span></Link>
              <Link to="/projecten" className="st-link text-[14px]">{head.viewProjects} <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type Photo = { src: string; srcSet?: string; alt: string };
type Value = { title: string; text: string };

// Study A, values: the photo column stays on screen and changes with the value you read.
export function ValuesFilm({ label, title, text, values, photos }: { label: string; title: string; text: string; values: Value[]; photos: Photo[] }) {
  const [active, setActive] = useState(0);
  const list = useRef<HTMLUListElement>(null);
  useEffect(() => {
    const items = [...(list.current?.children ?? [])] as HTMLElement[];
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => { if (entry.isIntersecting) setActive(items.indexOf(entry.target as HTMLElement)); });
    }, { rootMargin: '-48% 0px -48% 0px' });
    items.forEach((item) => observer.observe(item));
    return () => observer.disconnect();
  }, []);
  return (
    <section className="ab-values" aria-labelledby="waarom-heading">
      <div className="st-wrap st-grid">
        <div className="ab-values-media col-span-12 md:col-span-5">
          {photos.map((photo, index) => (
            <img key={photo.src} src={photo.src} srcSet={photo.srcSet} sizes="(min-width: 768px) 40vw, 100vw" alt={photo.alt} loading="lazy" decoding="async" data-on={index === active || undefined} />
          ))}
        </div>
        <div className="col-span-12 md:col-start-7 md:col-span-6">
          <div className="ab-values-intro">
            <p className="st-label">{label}</p>
            <h2 id="waarom-heading" className="st-h2 mt-6">{title}</h2>
            <p className="st-text mt-6 max-w-[32rem]">{text}</p>
          </div>
          <ul ref={list} className="ab-values-list">
            {values.map((value, index) => (
              <li key={value.title} data-on={index === active || undefined}>
                <h3 className="st-serif">{value.title}</h3>
                <p className="st-text mt-5 max-w-[26rem]">{value.text}</p>
              </li>
            ))}
          </ul>
        </div>
      </div>
    </section>
  );
}

// Study A, promise: the mirror film beside the three promises, on beige.
export function PromisesFilm({ label, title, text, promises }: { label: string; title: string; text: string; promises: string[] }) {
  return (
    <section className="st-sec bg-c-eae6de ab-promises" aria-labelledby="belofte-heading">
      <div className="st-wrap st-grid gap-y-12">
        <div className="col-span-12 md:col-span-5">
          <AutoFilm className="ab-promises-film" src="/media/over-ons/spiegels.mp4" poster="/media/over-ons/spiegels.jpg" label={title} />
        </div>
        <div className="col-span-12 md:col-start-7 md:col-span-6 md:self-center">
          <p className="st-label">{label}</p>
          <h2 id="belofte-heading" className="st-h2 mt-6 max-w-[11em]">{title}</h2>
          <p className="st-text mt-6 max-w-[28rem]">{text}</p>
          <ul className="ab-promises-list mt-12">
            {promises.map((promise) => <li key={promise} className="st-serif">{promise}</li>)}
          </ul>
        </div>
      </div>
    </section>
  );
}

const layerImages = [layer0, layer1, layer2, layer3];

// Study B: a tiled wall in section (Blender), pulled apart layer by layer as you scroll.
// The list reads from the tiles inwards: layers in front of the one you read slide away
// and fade, so each layer in turn lies open.
export function WallLayers() {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const names = t('studio.layersNames').split('|');
  const texts = t('studio.layersTexts').split('|');
  const [active, setActive] = useState(-1);
  useStickyProgress(ref, (progress) => {
    // without motion the wall stays open with every layer solid and every text shown
    const next = progress < 0.22 || reduced() ? -1 : Math.min(3, Math.floor((progress - 0.22) / 0.17));
    setActive((current) => (current === next ? current : next));
  });
  // names run from the tiles inwards; the images from the substrate outwards
  const activeImage = active < 0 ? -1 : 3 - active;
  return (
    <section ref={ref} className="ab-layers" aria-labelledby="layers-heading">
      <div className="ab-layers-stage">
        <div className="st-wrap st-grid h-full content-center gap-y-6">
          <div className="col-span-12 md:col-span-5 lg:col-span-4 ab-layers-copy">
            <p className="st-label">{t('studio.layersLabel')}</p>
            <h2 id="layers-heading" className="st-h2 mt-5">{t('studio.layersTitle')}</h2>
            <p className="st-text mt-5 max-w-[28rem] ab-layers-intro">{t('studio.layersText')}</p>
            <ol className="ab-layers-list mt-8">
              {names.map((name, index) => (
                <li key={name} data-on={index === active || undefined}>
                  <span className="ab-layers-no st-nums">{String(index + 1).padStart(2, '0')}</span>
                  <span className="st-serif ab-layers-name">{name}</span>
                  <p className="st-small ab-layers-text">{texts[index]}</p>
                </li>
              ))}
            </ol>
          </div>
          <div className="col-span-12 md:col-start-6 md:col-span-7 lg:col-start-6 lg:col-span-7 ab-layers-model" role="img" aria-label={t('studio.layersAlt')}>
            {layerImages.map((image, index) => (
              <img key={image} src={image} alt="" style={{ '--i': index - 1.5 } as React.CSSProperties} data-state={activeImage < 0 ? undefined : index > activeImage ? 'off' : index === activeImage ? 'on' : 'under'} decoding="async" />
            ))}
          </div>
        </div>
      </div>
    </section>
  );
}

// Study C: one attic bathroom through a working day. Scrolling moves the film (and the
// sun across the floor) from 08:00 to 18:00 while the statement and values pass beside it.
export function Daylight({ head, values, quote }: { head: Head; values: Value[]; quote: string }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const clock = useRef<HTMLSpanElement>(null);
  const target = useRef(0);
  const [chapter, setChapter] = useState(0);
  const chapters = 2 + values.length;

  useStickyProgress(ref, (progress) => {
    target.current = progress;
    const next = Math.min(chapters - 1, Math.floor(progress * chapters * 0.999));
    setChapter((current) => (current === next ? current : next));
    if (clock.current && !reduced()) {
      const minutes = 8 * 60 + Math.round(progress * 600 / 15) * 15;
      clock.current.textContent = `${String(Math.floor(minutes / 60)).padStart(2, '0')}:${String(minutes % 60).padStart(2, '0')}`;
    }
  });

  // ease the film towards the scroll position, so seeking stays smooth
  useEffect(() => {
    const film = video.current;
    if (!film || reduced()) return undefined;
    let shown = 0;
    let frame = 0;
    const tick = () => {
      frame = requestAnimationFrame(tick);
      if (!film.duration) return;
      const goal = target.current * (film.duration - 0.05);
      if (Math.abs(goal - shown) < 0.02) return;
      shown += (goal - shown) * 0.18;
      if (!film.seeking) film.currentTime = shown;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  return (
    <section ref={ref} className="ab-day" aria-labelledby="about-title" style={{ '--chapters': chapters } as React.CSSProperties}>
      <div className="ab-day-stage">
        <div className="ab-day-film">
          <video ref={video} src="/media/over-ons/daglicht.mp4" poster="/media/over-ons/daglicht.jpg" muted playsInline preload="auto" aria-label={t('studio.dayAria')} />
          <p className="ab-day-clock" aria-hidden="true">
            <span>{t('studio.dayHours')}</span>
            <span ref={clock} className="st-nums">{t('studio.dayFrom')}</span>
            <span className="ab-day-bar"><span /></span>
            <span className="st-nums">{t('studio.dayTo')}</span>
          </p>
        </div>
        <div className="ab-day-copy">
          <div className="ab-day-chapter" data-on={chapter === 0 || undefined}>
            <p className="st-label">{head.label}</p>
            <h1 id="about-title" className="st-page-title mt-6">{head.title}</h1>
            <p className="st-text mt-7 max-w-[30rem]">{head.description}</p>
          </div>
          {values.map((value, index) => (
            <div key={value.title} className="ab-day-chapter" data-on={chapter === index + 1 || undefined}>
              <h2 className="ab-day-title st-serif">{value.title}</h2>
              <p className="st-text mt-6 max-w-[26rem]">{value.text}</p>
            </div>
          ))}
          <div className="ab-day-chapter" data-on={chapter === chapters - 1 || undefined}>
            <blockquote className="ab-day-title st-serif">{quote}</blockquote>
            <div className="mt-9 flex flex-wrap items-center gap-x-10 gap-y-5">
              <Link to="/contact" className="st-btn">{head.consultation} <span className="st-arrow" aria-hidden="true">↗</span></Link>
              <Link to="/projecten" className="st-link text-[14px]">{head.viewProjects} <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
