import React from 'react';
import Header from '../Header';
import Footer from '../Footer';
import WhatsAppButton from '../WhatsAppButton';
import ContactKnow from '../contact/ContactKnow';
import HomeContact from '../home/HomeContact';
import { useScrollMotion } from '../home/useScrollMotion';
import windowLight from '../../assets/light/window-light.png?w=1600&format=webp';
import type { FaqPage } from '../../content/defaults';

interface ServicePageProps {
  /** Whose questions from the admin are answered at the end, before the general ones. */
  questions: FaqPage;
  children: React.ReactNode;
}

// The frame of the service pages: the menu, the window light that falls over the plastered parts, and at
// the end the questions, the service area and the way to get in touch.
export default function ServicePage({ questions, children }: ServicePageProps) {
  useScrollMotion(questions, { rise: false });

  return (
    <div className="st" style={{ '--st-light': `url(${windowLight})` } as React.CSSProperties}>
      <Header />
      <main id="main" tabIndex={-1}>
        {children}
        <ContactKnow pages={[questions, 'algemeen']} />
        <HomeContact />
      </main>
      <Footer />
      <WhatsAppButton />
    </div>
  );
}
