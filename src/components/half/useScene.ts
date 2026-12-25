import React, { useLayoutEffect, useRef, useState } from 'react';
import { jumpTo } from '../../lib/smoothScroll';

/** The height of the site's header, which lies over every scene. */
export const HEADER = 74;

// A tall section whose stage sticks to the screen while the visitor scrolls through it. `onProgress`
// gets how far they are: 0 when the stage starts to stick, 1 when it lets go.
//
// The section stands still, laid out as a normal page, for visitors who ask for less motion, in a
// browser without the CSS it needs (data-moves, set in the head of index.html), when its words do not
// fit on the screen (`fits`, asked while the section is laid out to move) and after `stop`. It then has
// data-still. `still` is null until that is known. `words` is something that changes with the texts: in
// another language, or changed in the admin, they take another size.
export function useScene(
  section: React.RefObject<HTMLElement | null>,
  stage: React.RefObject<HTMLElement | null>,
  words: unknown,
  onProgress: (progress: number) => void,
  fits: () => boolean,
) {
  const [still, setStill] = useState<boolean | null>(null);
  const latest = useRef({ onProgress, fits });
  latest.current = { onProgress, fits };
  const stopped = useRef(false);
  const decide = useRef<() => void>(() => undefined);

  useLayoutEffect(() => {
    const element = section.current, board = stage.current;
    if (!element || !board) return undefined;
    const calm = window.matchMedia('(prefers-reduced-motion: reduce)');
    let width = 0, frame = 0, progress = 0;

    let seen = true;
    const update = () => {
      frame = 0;
      // On a turn of the phone the layout comes first: `measure` puts the visitor back.
      if (window.innerWidth !== width || element.hasAttribute('data-still')) return;
      const box = element.getBoundingClientRect(), before = seen;
      seen = box.bottom > 0 && box.top < window.innerHeight;
      // Out of sight there is nothing to draw; once more on the way out, so the scene ends as it should.
      if (!seen && !before) return;
      const span = box.height - board.offsetHeight;
      progress = span > 0 ? Math.min(1, Math.max(0, -box.top / span)) : 0;
      latest.current.onProgress(progress);
    };
    const onScroll = () => { if (!frame) frame = requestAnimationFrame(update); };

    // As high as the screen with a phone's address bar in view, which stays the same when the bar hides.
    const ruler = document.createElement('div');
    ruler.style.cssText = 'position:fixed;top:0;left:0;width:100vw;height:100vh;height:100svh;visibility:hidden;pointer-events:none';
    document.body.append(ruler);
    decide.current = () => {
      element.removeAttribute('data-still');
      const stands = stopped.current || calm.matches || !document.documentElement.hasAttribute('data-moves') || !latest.current.fits();
      element.toggleAttribute('data-still', stands);
      setStill(stands);
    };

    const measure = () => {
      const before = progress, turned = width > 0 && window.innerWidth !== width;
      width = window.innerWidth;
      decide.current();
      const stands = element.hasAttribute('data-still');
      // A visitor halfway through the scene stays there; when it stands still now, they see the room itself.
      if (turned && before > 0 && before < 1) {
        const box = element.getBoundingClientRect();
        jumpTo(window.scrollY + box.top + (stands ? 0 : before * (box.height - board.offsetHeight)));
      }
      if (stands) progress = 0;
      update();
    };
    measure();
    const resized = new ResizeObserver(measure);
    resized.observe(ruler);
    calm.addEventListener('change', measure);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onScroll);
    // The words get their real size with their own typeface.
    let here = true;
    document.fonts?.ready.then(() => { if (here) measure(); });
    return () => {
      here = false;
      resized.disconnect();
      ruler.remove();
      calm.removeEventListener('change', measure);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onScroll);
      cancelAnimationFrame(frame);
    };
  }, [section, stage, words]);

  const stop = useRef(() => {
    stopped.current = true;
    decide.current();
  }).current;
  return { still, stop };
}
