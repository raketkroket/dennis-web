import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { jumpTo } from '../../lib/smoothScroll';
import { reduced, useStickyProgress } from './useStickyProgress';

// The opening of the about page: the walk-in shower film under a see-through header.

type Head = { label: string; title: string; description: string; consultation: string; viewProjects: string };

// First screen: the walk-in shower film fills the screen, then closes into a tall window while the
// statement writes itself in beside it, word by word, as far as you have scrolled.
export function FilmOpening({ head }: { head: Head }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const [paused, setPaused] = useState(false);
  useStickyProgress(ref);
  useEffect(() => {
    const film = video.current;
    if (!film) return;
    if (reduced()) film.pause();
    else void film.play().catch(() => undefined);
  }, []);
  const togglePlayback = () => {
    const film = video.current;
    if (!film) return;
    if (film.paused) void film.play().catch(() => undefined);
    else film.pause();
  };
  // The statement and its links arrive as you scroll. A keyboard visitor who tabs to a link
  // before then is taken to the end of the opening, where everything is in full view.
  const showStatement = (event: React.FocusEvent) => {
    const section = ref.current;
    if (!section || section.hasAttribute('data-still') || !(event.target as Element).matches(':focus-visible')) return;
    const end = section.getBoundingClientRect().top + window.scrollY + section.offsetHeight - window.innerHeight;
    if (window.scrollY < end - 1) requestAnimationFrame(() => jumpTo(end));
  };
  const words = head.title.split(' ');
  return (
    <section ref={ref} className="ab-film" aria-labelledby="about-title">
      <div className="ab-film-stage">
        <div className="ab-film-shade" aria-hidden="true" />
        <div className="ab-film-frame">
          <video ref={video} src="/media/over-ons/inloop.mp4" poster="/media/over-ons/inloop.jpg" muted loop playsInline preload="metadata" aria-label={t('studio.aboutFilmAria')} onPlay={() => setPaused(false)} onPause={() => setPaused(true)} />
        </div>
        <button type="button" className="ab-film-pause" onClick={togglePlayback} aria-label={paused ? t('studio.playFilm') : t('studio.pauseFilm')}>
          <i aria-hidden="true">
            {paused
              ? <svg width="9" height="10" viewBox="0 0 9 10"><path d="M0 0l9 5-9 5z" fill="currentColor" /></svg>
              : <svg width="8" height="10" viewBox="0 0 8 10"><path d="M0 0h2.5v10H0zM5.5 0H8v10H5.5z" fill="currentColor" /></svg>}
          </i>
        </button>
        <p className="ab-film-cue" aria-hidden="true">
          <span>{head.label}</span>
          <span className="ab-film-cue-line"><span /></span>
          <span>{t('studio.aboutScroll')}</span>
        </p>
        <div className="ab-film-text st-wrap st-grid" onFocus={showStatement}>
          <div className="col-span-12 landscape:col-span-6 md:col-span-6">
            <p className="st-label ab-film-in" style={{ '--d': 0 } as React.CSSProperties}>{head.label}</p>
            <h1 id="about-title" className="st-page-title mt-6" style={{ '--n': words.length } as React.CSSProperties}>
              {words.map((word, index) => (
                <React.Fragment key={`${word}-${index}`}>
                  <span className="ab-film-word" style={{ '--w': index } as React.CSSProperties}>{word}</span>
                  {index < words.length - 1 ? ' ' : null}
                </React.Fragment>
              ))}
            </h1>
            <p className="st-text mt-8 max-w-[30rem] ab-film-in" style={{ '--d': 1 } as React.CSSProperties}>{head.description}</p>
            <div className="ab-film-actions mt-9 flex flex-wrap items-center gap-x-10 gap-y-5 ab-film-in" style={{ '--d': 2 } as React.CSSProperties}>
              <Link to="/contact" className="st-btn">{head.consultation} <span className="st-arrow" aria-hidden="true">↗</span></Link>
              <Link to="/projecten" className="st-link text-[14px]">{head.viewProjects} <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
