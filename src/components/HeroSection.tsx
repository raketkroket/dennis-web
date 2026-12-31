import React, { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../i18n/useLanguage';
import { useLocalized } from '../i18n/format';
import { useHasMounted, useStartedOnClient } from '../lib/hydration';
import { useSiteContent } from '../content/SiteContentProvider';
import posterImage from '../assets/hero-video-poster.jpg?w=768;1280;1920&format=webp&as=picture';
import { pagePhotoAlt, usePagePhoto } from '../content/pagePhotos';

// The bathroom in the hero photo with a still camera: only the steam over the bath
// and the leaves outside move. A photo chosen in the admin replaces it.
const heroVideo = '/media/hero.mp4';

export default function HeroSection() {
  const { t, language } = useLanguage();
  const pick = useLocalized();
  const { projects } = useSiteContent();
  const mounted = useHasMounted();
  // First page load: show the prerendered content at once; animate on later visits.
  const animateIn = useStartedOnClient();
  const chosenPhoto = usePagePhoto('homeHero');
  const video = useRef<HTMLVideoElement>(null);
  const [videoAllowed, setVideoAllowed] = useState(false);
  const [videoShown, setVideoShown] = useState(false);
  const [paused, setPaused] = useState(false);
  // A chosen photo can arrive after the film has started; the film then makes way for it.
  const playVideo = videoAllowed && !chosenPhoto;
  const featured = projects.find((project) => project.isFeatured && project.cover);

  // The film only loads in the browser, and not for visitors who asked for
  // less motion or less data; the still is shown until it plays.
  useEffect(() => {
    const lessMotion = window.matchMedia('(prefers-reduced-motion: reduce)').matches;
    const saveData = (navigator as Navigator & { connection?: { saveData?: boolean } }).connection?.saveData;
    if (!lessMotion && !saveData) setVideoAllowed(true);
  }, []);

  useEffect(() => {
    const element = video.current;
    if (!element) return;
    element.muted = true;
    element.play().catch(() => {});
    return () => {
      // A film that is only taken off the page keeps downloading.
      element.removeAttribute('src');
      element.load();
      // If the film comes back, it starts and fades in as on a first visit.
      setVideoShown(false);
      setPaused(false);
    };
  }, [playVideo]);

  const togglePlayback = () => {
    const element = video.current;
    if (!element) return;
    if (element.paused) {
      element.play().catch(() => {});
      setPaused(false);
    } else {
      element.pause();
      setPaused(true);
    }
  };

  const alt = chosenPhoto
    ? pagePhotoAlt(chosenPhoto, language)
    : language === 'en'
      ? 'Light bathroom with a freestanding bath, a lit niche, a wooden vanity unit and a tall window onto greenery'
      : 'Lichte badkamer met vrijstaand bad, verlichte nis, houten wastafelmeubel en een hoog raam met uitzicht op groen';

  return (
    <section className="st-hero" aria-labelledby="st-hero-title">
      {/* decoding: a chosen photo takes over from the still at once, without a dark moment in between. */}
      <img
        src={chosenPhoto?.image.src ?? posterImage.img.src}
        srcSet={chosenPhoto ? chosenPhoto.image.srcSet : Object.values(posterImage.sources)[0]}
        sizes="100vw"
        alt={alt}
        width={1920}
        height={1021}
        fetchPriority="high"
        decoding={chosenPhoto ? 'sync' : 'async'}
        className="st-hero-media"
      />
      {mounted && playVideo && (
        <video
          ref={video}
          src={heroVideo}
          autoPlay
          muted
          loop
          playsInline
          preload="auto"
          aria-hidden="true"
          tabIndex={-1}
          onPlaying={() => setVideoShown(true)}
          className={`st-hero-media transition-opacity duration-1000 ${videoShown ? 'opacity-100' : 'opacity-0'}`}
        />
      )}
      <div className="st-hero-shade" />

      <div className="st-hero-body">
        <div className="st-wrap st-grid items-end gap-y-8">
          <div className="col-span-12 lg:col-span-8">
            <p className={`st-hero-kicker ${animateIn ? 'st-rise' : ''}`}>{t('studio.heroKicker')}</p>
            <h1 id="st-hero-title" className={animateIn ? 'st-rise' : ''}>{t('studio.heroTitle')}</h1>
            <div className={animateIn ? 'st-rise-2' : ''}>
              <p className="st-hero-text">{t('studio.heroText')}</p>
              <p className="st-hero-actions">
                <Link to="/configurator" className="st-btn st-btn-light">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
                <Link to="/projecten" className="st-link">{t('studio.heroProjects')} <span aria-hidden="true">↗</span></Link>
              </p>
            </div>
          </div>

          <div className="st-hero-aside">
            {featured?.cover && (
              <Link to={`/projecten?project=${featured.slug}`} className="st-hero-feature group">
                <img src={featured.cover.image.src} srcSet={featured.cover.image.srcSet} sizes="84px" alt={pick(featured.cover.altNl, featured.cover.altEn)} width={84} height={108} loading="lazy" decoding="async" />
                <span className="block pb-1">
                  <span className="st-label !text-c-f7f5f0">{t('studio.heroFeatured')}</span>
                  <span className="st-serif mt-1 block text-[1.3rem] leading-tight">{pick(featured.titleNl, featured.titleEn)}</span>
                  <span className="mt-2 inline-flex items-center gap-2 text-[13px] text-c-f7f5f0 underline decoration-transparent underline-offset-4 transition-colors group-hover:decoration-c-f7f5f0/60">{t('studio.viewProject')} <span className="st-arrow" aria-hidden="true">↗</span></span>
                </span>
              </Link>
            )}
          </div>
        </div>
        {/* Always in the layout, shown once the film plays, so nothing moves when it starts. Its words
            say what it will do (pause or play), so it is a plain button, not a pressed/unpressed one. */}
        <div className="st-wrap mt-6 flex justify-end lg:mt-8">
          <button type="button" className={`st-pause ${mounted && playVideo ? '' : 'invisible'}`} onClick={togglePlayback} disabled={!(mounted && playVideo)}>
              <i aria-hidden="true">
                {paused
                  ? <svg width="9" height="10" viewBox="0 0 9 10"><path d="M0 0l9 5-9 5z" fill="currentColor" /></svg>
                  : <svg width="8" height="10" viewBox="0 0 8 10"><path d="M0 0h2.5v10H0zM5.5 0H8v10H5.5z" fill="currentColor" /></svg>}
              </i>
              {paused ? t('studio.playFilm') : t('studio.pauseFilm')}
          </button>
        </div>
      </div>
    </section>
  );
}
