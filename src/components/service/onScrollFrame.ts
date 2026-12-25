/** Calls `update` now and after every scroll or resize, at most once per frame. Returns how to stop that. */
export function onScrollFrame(update: () => void) {
  let frame = 0;
  const ask = () => {
    if (!frame) frame = requestAnimationFrame(() => { frame = 0; update(); });
  };
  update();
  window.addEventListener('scroll', ask, { passive: true });
  window.addEventListener('resize', ask);
  return () => {
    window.removeEventListener('scroll', ask);
    window.removeEventListener('resize', ask);
    cancelAnimationFrame(frame);
  };
}
