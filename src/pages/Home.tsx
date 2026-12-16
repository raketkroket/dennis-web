import React, { useEffect } from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import HeroSection from '../components/HeroSection';
import HomeIntro from '../components/home/HomeIntro';
import HomeProjects from '../components/home/HomeProjects';
import HomeServices from '../components/home/HomeServices';
import HomeCalculator from '../components/home/HomeCalculator';
import HomeReviews from '../components/home/HomeReviews';
import HomeContact from '../components/home/HomeContact';
import WhatsAppButton from '../components/WhatsAppButton';
import { useStudy } from '../components/home/useStudy';
import HomeBand from '../components/home/HomeBand';

export default function Home() {
  const study = useStudy();

  // Study C: things below the screen wait, then open as they scroll in. Only after the page
  // has loaded, and only for what is not yet visible, so nothing is hidden without scripts.
  useEffect(() => {
    if (study !== 'c' || window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const pick = (selector: string, kind: string) => [...document.querySelectorAll<HTMLElement>(selector)].map((element) => { element.classList.add(kind); return element; });
    const targets = [
      ...pick('.st-work-media, .st-services-photo, .st-compare, .st-band-media', 'st-reveal-img'),
      ...pick('.st-h2, .st-quote, .st-facts > div, .st-index li, .st-work-cap, .st-quote-more figure, .st-contact-list li', 'st-reveal-text'),
    ];
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('st-await');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -12% 0px' });
    targets.forEach((element, index) => {
      if (element.getBoundingClientRect().top < window.innerHeight) return;
      element.classList.add('st-await');
      element.style.transitionDelay = `${(index % 3) * 90}ms`;
      observer.observe(element);
    });
    return () => observer.disconnect();
  }, [study]);
  return (
    <div className="st" data-study={study ?? undefined}>
      <Header />
      <main id="main" tabIndex={-1}>
        <HeroSection />
        <HomeIntro />
        {study === 'a' && <HomeBand />}
        <HomeProjects />
        <HomeServices />
        <HomeCalculator />
        <HomeReviews />
        <HomeContact />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
