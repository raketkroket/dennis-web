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
import WhatsAppButton from '../components/WhatsAppButton';
import { useStudy } from '../components/home/useStudy';
import HomeBand from '../components/home/HomeBand';
import HomeProcess from '../components/home/HomeProcess';

export default function Home() {
  const study = useStudy();

  return (
    <div className="st" data-study={study ?? undefined}>
      <Header />
      <main id="main" tabIndex={-1}>
        <HeroSection />
        <HomeIntro />
        {study === 'a' && <HomeBand />}
        <HomeProjects />
        {study === 'd' && <HomeProcess />}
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
