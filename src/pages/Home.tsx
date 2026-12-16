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

export default function Home() {
  return (
    <div className="st">
      <Header />
      <main id="main" tabIndex={-1}>
        <HeroSection />
        <HomeIntro />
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
