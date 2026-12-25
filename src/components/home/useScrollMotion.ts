import { useEffect } from 'react';

// Movement on the home page as you scroll, started only after the page is on screen, so
// nothing is hidden for visitors without scripts and nothing moves for those who ask for
// less motion:
// - headings, text and photos below the screen rise in as they arrive (a page can opt out:
//   on Contact only the opening moves, and nothing further down waits to appear);
// - photos drift slowly inside their frames;
// - the window light on the paper sections slides along, as if the sun moves. A section can carry
//   the light as its own element (.st-lit-layer); then only that element moves, which is much
//   cheaper than restyling the whole section on every frame.
const rising = ['.st-h2', '.st-sec .st-text', '.st-facts > div', '.st-work', '.st-index li', '.st-quote', '.st-quote-more figure', '.st-process-stage', '.st-rule', '.st-contact-list li', '.st-services-photo', '.st-values li', '.st-promises li', '.st-faq details'].join(',');
const drifting = '.st-work-media img, .st-services-photo img, .st-about-photo img';

export function useScrollMotion(key: unknown, { rise = true }: { rise?: boolean } = {}) {
  useEffect(() => {
    if (window.matchMedia('(prefers-reduced-motion: reduce)').matches) return undefined;
    const root = document.querySelector<HTMLElement>('.st');
    if (!root) return undefined;

    const waiting = rise ? [...root.querySelectorAll<HTMLElement>(rising)].filter((element) => element.getBoundingClientRect().top > window.innerHeight * 0.92) : [];
    const observer = new IntersectionObserver((entries) => {
      entries.forEach((entry) => {
        if (!entry.isIntersecting) return;
        entry.target.classList.remove('st-wait');
        observer.unobserve(entry.target);
      });
    }, { rootMargin: '0px 0px -8% 0px' });
    waiting.forEach((element, index) => {
      element.style.setProperty('--st-delay', `${(index % 3) * 90}ms`);
      element.classList.add('st-wait');
      observer.observe(element);
    });
    // A keyboard visitor can reach a part before it has risen in: show it at once.
    const reveal = (event: FocusEvent) => {
      const element = (event.target as Element | null)?.closest?.('.st-wait');
      if (!element) return;
      element.classList.remove('st-wait');
      observer.unobserve(element);
    };
    document.addEventListener('focusin', reveal);

    const photos = [...root.querySelectorAll<HTMLElement>(drifting)];
    const lit = [...root.querySelectorAll<HTMLElement>('.st-lit')].map((section) => ({ section, layer: section.querySelector<HTMLElement>(':scope > .st-lit-layer') }));
    let frame = 0;
    const update = () => {
      frame = 0;
      const height = window.innerHeight;
      photos.forEach((photo) => {
        const box = photo.parentElement!.getBoundingClientRect();
        if (box.bottom < -100 || box.top > height + 100) return;
        const progress = (box.top + box.height / 2 - height / 2) / height;
        photo.style.setProperty('--st-drift', `${(progress * -5).toFixed(2)}%`);
      });
      lit.forEach(({ section, layer }) => {
        const box = section.getBoundingClientRect();
        if (box.bottom < 0 || box.top > height) return;
        // From 1 as the section comes into view to -1 as it leaves, however tall it is: the light never
        // travels further than it reaches over the edges (see .st-lit-layer).
        const progress = (box.top + box.height / 2 - height / 2) / ((height + box.height) / 2);
        const x = `${(progress * 90).toFixed(1)}px`;
        const y = `${(progress * -60).toFixed(1)}px`;
        if (layer) {
          layer.style.transform = `translate3d(${x}, ${y}, 0)`;
        } else {
          section.style.setProperty('--st-light-x', x);
          section.style.setProperty('--st-light-y', y);
        }
      });
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };
    update();
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    return () => {
      observer.disconnect();
      document.removeEventListener('focusin', reveal);
      waiting.forEach((element) => element.classList.remove('st-wait'));
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [key, rise]);
}
