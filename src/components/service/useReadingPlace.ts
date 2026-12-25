import { useEffect } from 'react';
import { jumpTo } from '../../lib/smoothScroll';

const readable = ':is(main, footer) :is(h2, h3, h4, p, li, tr, dt, img, summary)';

// When a phone or tablet is turned, every part of the page gets another height and the browser would show
// another part of it. This keeps what the visitor was reading in the middle of the screen. In the opening
// useScene.ts does that.
export function useReadingPlace() {
  useEffect(() => {
    if (!window.matchMedia('(pointer: coarse)').matches) return undefined;
    const page = document.documentElement;
    let width = page.clientWidth, noting = 0, settling = 0, read: { element: Element; part: number } | null = null;

    const note = () => {
      const middle = window.innerHeight / 2, opening = document.querySelector('.ha')?.getBoundingClientRect();
      let nearest = Infinity;
      read = null;
      if (opening && opening.bottom > middle) return;
      document.querySelectorAll(readable).forEach((element) => {
        const { top, bottom, height } = element.getBoundingClientRect();
        const away = Math.max(top - middle, middle - bottom, 0) + height / 1000;
        if (!height || away >= nearest) return;
        nearest = away;
        read = { element, part: (middle - top) / height };
      });
    };
    const onScroll = () => {
      window.clearTimeout(noting);
      if (!settling) noting = window.setTimeout(note, 160);
    };
    const back = () => {
      if (!read?.element.isConnected) return;
      const { top, height } = read.element.getBoundingClientRect(), off = top + read.part * height - window.innerHeight / 2;
      if (Math.abs(off) > 2) jumpTo(window.scrollY + off);
    };
    const release = () => {
      window.clearTimeout(settling);
      settling = 0;
    };
    const onResize = () => {
      if (page.clientWidth === width) return;
      width = page.clientWidth;
      window.clearTimeout(noting);
      release();
      requestAnimationFrame(() => requestAnimationFrame(back));
      // Safari sets a position of its own at the end of the turn. What these jumps scroll is not a new place.
      settling = window.setTimeout(() => {
        back();
        settling = window.setTimeout(release, 150);
      }, 450);
    };
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize);
    window.addEventListener('touchstart', release, { passive: true });
    return () => {
      window.clearTimeout(noting);
      release();
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      window.removeEventListener('touchstart', release);
    };
  }, []);
}
