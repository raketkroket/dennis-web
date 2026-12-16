import React from 'react';
import Header from '../components/Header';
import Footer from '../components/Footer';
import HeroSection from '../components/HeroSection';
import HomeIntro from '../components/home/HomeIntro';
import HomeProjects from '../components/home/HomeProjects';
import HomeServices from '../components/home/HomeServices';
import HomeCalculator from '../components/home/HomeCalculator';
import HomeReviews from '../components/home/HomeReviews';
import HomeContact from '../components/home/HomeContact';
import HomeAreas from '../components/home/HomeAreas';
import WhatsAppButton from '../components/WhatsAppButton';
import { useStudy } from '../components/home/useStudy';
import HomeBand from '../components/home/HomeBand';
import HomeProcess from '../components/home/HomeProcess';
import { useScrollMotion } from '../components/home/useScrollMotion';
// A soft shadow of sunlight through a window and leaves (rendered in Blender), laid over the paper sections.
import windowLight from '../assets/light/window-light.png?w=1600&format=webp';

export default function Home() {
  const study = useStudy();
  useScrollMotion(study);

  return (
    <div className="st" data-study={study ?? undefined} style={{ '--st-light': `url(${windowLight})` } as React.CSSProperties}>
      <Header />
      <main id="main" tabIndex={-1}>
        <HeroSection />
        <HomeIntro />
        {study === 'a' && <HomeBand />}
        <HomeProjects />
        <HomeProcess />
        <HomeServices />
        {study === 'e' && <HomeCalculator />}
        <HomeReviews />
        <HomeAreas />
        <HomeContact />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
