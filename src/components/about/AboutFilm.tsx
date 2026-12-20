import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';

// The two moving parts of the about page: the shower film that opens it, and the story,
// a slow camera move into a finished bathroom that follows the scroll.

const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// How far the visitor has scrolled through a tall section whose stage sticks to the screen:
// 0 when its top reaches the top of the screen, 1 when its bottom reaches the bottom.
// Written to --p on the section; `onProgress` gets the same number. Without motion the
// section gets data-still and its CSS lays everything out as a normal page.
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

type Head = { label: string; title: string; description: string; consultation: string; viewProjects: string };

// First screen: the walk-in shower film fills the screen, then closes into a tall window while the
// statement writes itself in beside it, word by word, as far as you have scrolled.
export function FilmOpening({ head }: { head: Head }) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  useStickyProgress(ref);
  useEffect(() => {
    const film = video.current;
    if (!film) return;
    if (reduced()) film.pause();
    else void film.play().catch(() => undefined);
  }, []);
  const words = head.title.split(' ');
  return (
    <section ref={ref} className="ab-film" aria-labelledby="about-title">
      <div className="ab-film-stage">
        <div className="ab-film-shade" aria-hidden="true" />
        <div className="ab-film-frame">
          <video ref={video} src="/media/over-ons/inloop.mp4" poster="/media/over-ons/inloop.jpg" muted loop playsInline preload="metadata" aria-label={t('studio.aboutFilmAria')} />
        </div>
        <p className="ab-film-cue" aria-hidden="true">
          <span>{head.label}</span>
          <span className="ab-film-cue-line"><span /></span>
          <span>{t('studio.aboutScroll')}</span>
        </p>
        <div className="ab-film-text st-wrap st-grid">
          <div className="col-span-12 md:col-span-6">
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
            <div className="mt-9 flex flex-wrap items-center gap-x-10 gap-y-5 ab-film-in" style={{ '--d': 2 } as React.CSSProperties}>
              <Link to="/contact" className="st-btn">{head.consultation} <span className="st-arrow" aria-hidden="true">↗</span></Link>
              <Link to="/projecten" className="st-link text-[14px]">{head.viewProjects} <span aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

type Value = { title: string; text: string };
type StoryProps = {
  why: { label: string; title: string; text: string };
  values: Value[];
  promise: { label: string; title: string; promises: string[]; cta: string };
};

// The story: one film of a camera walking slowly into a finished bathroom. Scrolling moves
// the camera; the plate in the corner tells why Denra works the way it does, one part at a
// time, and ends on what you may expect.
export function AboutStory({ why, values, promise }: StoryProps) {
  const { t } = useLanguage();
  const ref = useRef<HTMLElement>(null);
  const video = useRef<HTMLVideoElement>(null);
  const target = useRef(0);
  const total = 2 + values.length;
  const [part, setPart] = useState(0);

  useStickyProgress(ref, (progress) => {
    target.current = progress;
    // the film opens up over the first stretch; the parts share the rest
    const story = Math.min(1, Math.max(0, (progress - 0.06) / 0.94));
    const next = Math.min(total - 1, Math.floor(story * total));
    setPart((current) => (current === next ? current : next));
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
      if (Math.abs(goal - shown) < 0.01) return;
      shown += (goal - shown) * 0.16;
      if (!film.seeking) film.currentTime = shown;
    };
    frame = requestAnimationFrame(tick);
    return () => cancelAnimationFrame(frame);
  }, []);

  const on = (index: number) => (part === index || undefined);
  return (
    <section ref={ref} className="ab-story" aria-labelledby="waarom-heading" style={{ '--parts': total } as React.CSSProperties}>
      <div className="ab-story-stage">
        <div className="ab-story-film">
          <video ref={video} src="/media/over-ons/verhaal.mp4" poster="/media/over-ons/verhaal.jpg" muted playsInline preload="auto" aria-label={t('studio.storyAria')} />
        </div>
        <div className="ab-story-plate">
          <p className="ab-story-count" aria-hidden="true">
            <span className="st-nums">{String(part + 1).padStart(2, '0')}</span>
            <span className="ab-story-bar"><span /></span>
            <span className="st-nums">{String(total).padStart(2, '0')}</span>
          </p>
          <div className="ab-story-parts">
            <div className="ab-story-part" data-on={on(0)}>
              <p className="st-label">{why.label}</p>
              <h2 id="waarom-heading" className="ab-story-title st-serif">{why.title}</h2>
              <p className="st-text ab-story-text">{why.text}</p>
            </div>
            {values.map((value, index) => (
              <div key={value.title} className="ab-story-part" data-on={on(index + 1)}>
                <h3 className="ab-story-title st-serif">{value.title}</h3>
                <p className="st-text ab-story-text">{value.text}</p>
              </div>
            ))}
            <div className="ab-story-part" data-on={on(total - 1)}>
              <p className="st-label">{promise.label}</p>
              <h2 className="ab-story-title st-serif">{promise.title}</h2>
              <ul className="ab-story-promises">
                {promise.promises.map((item) => <li key={item}>{item}</li>)}
              </ul>
              <Link to="/contact" className="st-btn ab-story-cta">{promise.cta} <span className="st-arrow" aria-hidden="true">↗</span></Link>
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}
