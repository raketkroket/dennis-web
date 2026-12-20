import React, { useEffect, useRef } from 'react';

export const reduced = () => typeof window !== 'undefined' && window.matchMedia('(prefers-reduced-motion: reduce)').matches;

// How far the visitor has scrolled through a tall section whose stage sticks to the screen:
// 0 when its top reaches the top of the screen, 1 when its bottom reaches the bottom.
// Written to --p on the section; `onProgress` gets the same number. Without motion the
// section gets data-still and its CSS lays everything out as a normal page.
export function useStickyProgress(ref: React.RefObject<HTMLElement | null>, onProgress?: (progress: number) => void) {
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
