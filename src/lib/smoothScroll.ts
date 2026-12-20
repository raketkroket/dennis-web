import Lenis from 'lenis';
import 'lenis/dist/lenis.css';

// Smooth scrolling for mouse wheels and trackpads. Touch scrolling stays native, the admin
// keeps the browser's own scrolling, and visitors who ask for less motion get none.
let lenis: Lenis | null = null;

export function startSmoothScroll(): Lenis | null {
  if (lenis || typeof window === 'undefined') return lenis;
  if (window.matchMedia('(prefers-reduced-motion: reduce)').matches || window.location.pathname.startsWith('/admin')) return null;
  lenis = new Lenis({ lerp: 0.1, smoothWheel: true, autoRaf: true, anchors: true, allowNestedScroll: true });

  // Menus and lightboxes lock the page with overflow: hidden on <body>; pause while they do.
  const observer = new MutationObserver(() => {
    if (document.body.style.overflow === 'hidden') lenis?.stop();
    else lenis?.start();
  });
  observer.observe(document.body, { attributes: true, attributeFilter: ['style'] });
  return lenis;
}

/** Jumps to a scroll position at once, also while a smooth scroll is under way. */
export function jumpTo(top: number) {
  if (lenis) lenis.scrollTo(top, { immediate: true, force: true });
  else window.scrollTo({ top, left: 0, behavior: 'instant' as ScrollBehavior });
}

/** Jumps to the top at once, also while a smooth scroll is under way. */
export function jumpToTop() {
  jumpTo(0);
}
