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

function place(top: number) {
  if (lenis) {
    // The page may have just been swapped for a longer one: measure it first, or the jump stops
    // at the end of the old page.
    lenis.resize();
    lenis.scrollTo(top, { immediate: true, force: true });
  } else window.scrollTo({ top, left: 0, behavior: 'instant' as ScrollBehavior });
}

let stopHolding: (() => void) | null = null;

// What the visitor has done since the page was loaded, noted by the script in the head of index.html,
// so also from before this one ran. A visitor who has moved the page keeps their own position; a
// click, tap or key press that moved nothing leaves the noted position to be put back, which is the
// only way back for a step the browser does not restore itself.
function visitorMovedPage() {
  const input = (window as Window & { denraInput?: number | 'scrolled' }).denraInput;
  return input === 'scrolled' || (typeof input === 'number' && Math.abs(window.scrollY - input) > 1);
}

/** Scrolls to a position smoothly, for buttons that show their answer in another part of the page. */
export function glideTo(top: number) {
  stopHolding?.();
  if (lenis) lenis.scrollTo(top, { duration: 1.1 });
  else window.scrollTo({ top, behavior: 'instant' as ScrollBehavior });
}

/** Jumps to a scroll position at once, also while a smooth scroll is under way. */
export function jumpTo(top: number) {
  stopHolding?.();
  place(top);
}

/**
 * Puts a returning visitor back where they were. A page can still change height for a moment after
 * it is shown (review texts measured, reviews that were there when the visitor left arriving again),
 * which would move the view; so the position is put back each time the page changes size, until the
 * page is as tall as when the visitor left (`height`), the visitor scrolls, taps, clicks or types, or
 * a few seconds have passed. From then on the browser's own scroll anchoring keeps their place, also
 * when something arrives that was not there before.
 */
export function restoreScroll(top: number, height?: number) {
  stopHolding?.();
  place(top);
  const settled = () => height !== undefined && Math.abs(document.documentElement.scrollHeight - height) <= 1 && Math.abs(window.scrollY - top) <= 1;
  if (settled() || typeof ResizeObserver === 'undefined') return;
  let frame = 0;
  const observer = new ResizeObserver(() => {
    cancelAnimationFrame(frame);
    frame = requestAnimationFrame(() => {
      if (Math.abs(window.scrollY - top) > 1) place(top);
      if (settled()) stop();
    });
  });
  const stop = () => {
    observer.disconnect();
    cancelAnimationFrame(frame);
    window.clearTimeout(timer);
    if (stopHolding === stop) stopHolding = null;
  };
  const timer = window.setTimeout(stop, 4000);
  observer.observe(document.body);
  stopHolding = stop;
}

// Where the visitor was on each step of this tab's history, and how tall the page was then, so Back
// and Forward return there. Kept in sessionStorage, so a reload or a return from another site finds
// it too, and in memory, for a browser that blocks site storage. Storage is read afresh each time: a
// page the browser kept in memory must not write back an old copy.
const storageKey = 'denra-scroll';
const keptEntries = 60;
type Spot = [top: number, height: number];
const noted = new Map<string, Spot>();

function savedPositions(): Record<string, unknown> {
  try {
    const stored: unknown = JSON.parse(window.sessionStorage.getItem(storageKey) ?? '{}');
    return stored && typeof stored === 'object' ? stored as Record<string, unknown> : {};
  } catch {
    return {};
  }
}

/** Notes the scroll position for this history entry: where the page is now, or `top`. */
export function rememberScroll(entryKey: string, top = window.scrollY) {
  const spot: Spot = [Math.round(top), document.documentElement.scrollHeight];
  // The entry noted last moves to the end, so the oldest notes are the first to go.
  noted.delete(entryKey);
  noted.set(entryKey, spot);
  for (const key of noted.keys()) {
    if (noted.size <= keptEntries) break;
    noted.delete(key);
  }
  const all = savedPositions();
  delete all[entryKey];
  all[entryKey] = spot;
  const keys = Object.keys(all);
  keys.slice(0, Math.max(0, keys.length - keptEntries)).forEach((key) => delete all[key]);
  try {
    window.sessionStorage.setItem(storageKey, JSON.stringify(all));
  } catch {
    // Storage blocked or full: the note in memory still serves this page.
  }
}

/** The scroll position noted for this history entry, and the page's height then, if noted. */
export function rememberedScroll(entryKey: string): { top: number; height?: number } | undefined {
  // This page's own note comes first: it is the newest for every entry this page has shown.
  const spot = noted.get(entryKey) ?? savedPositions()[entryKey];
  const finite = (value: unknown): value is number => typeof value === 'number' && Number.isFinite(value);
  // A position noted before heights were kept is a bare number.
  if (finite(spot)) return { top: spot };
  if (Array.isArray(spot) && finite(spot[0])) return { top: spot[0], height: finite(spot[1]) ? spot[1] : undefined };
  return undefined;
}

// Every history entry gets a key of its own. React Router gives one only to the steps it makes
// itself; the first page of a visit, a page loaded in full and an in-page link (the skip link,
// "Naar boven", a table of contents) would all be "default" and overwrite each other's position.
function keyCurrentEntry(): string {
  const state = window.history.state as { key?: unknown; idx?: unknown } | null;
  if (typeof state?.key === 'string' && state.key) return state.key;
  const key = Math.random().toString(36).slice(2, 10);
  window.history.replaceState({ ...state, key, idx: state?.idx ?? null }, '');
  return key;
}

// The history entry whose page is on screen; null while the visitor is on the way to another one.
let shownEntry: string | null = null;

// Where the page was at the last scroll event. Chrome announces an in-page link (popstate) before it
// jumps to the target; Firefox and Safari jump first. The scroll event of the jump comes later in all
// three, so this is still the position before it.
let lastScrollY = 0;
// An in-page link the visitor just clicked, and where they were then: Safari announces the step only
// once the page has finished loading, which can be long after the jump.
let inPageClick: { entry: string; href: string; top: number; click: Event } | null = null;

/** Tells the scroll memory which history entry is on screen now. */
export function showingEntry(entryKey: string) {
  shownEntry = entryKey;
}

if (typeof window !== 'undefined') {
  // Before React Router reads the address, so the first entry has its key from the start.
  shownEntry = keyCurrentEntry();
  lastScrollY = window.scrollY;
  window.addEventListener('scroll', () => { lastScrollY = window.scrollY; }, { passive: true });
  window.addEventListener('click', (event) => {
    // Only a plain click follows a link in this tab.
    if (event.button !== 0 || event.metaKey || event.ctrlKey || event.shiftKey || event.altKey) return;
    const link = event.target instanceof Element ? event.target.closest('a[href]') : null;
    if (!(link instanceof HTMLAnchorElement) || !shownEntry || !link.hash || link.hasAttribute('download') || (link.target && link.target !== '_self')) return;
    const here = window.location;
    if (link.origin !== here.origin || link.pathname !== here.pathname || link.search !== here.search) return;
    inPageClick = { entry: shownEntry, href: link.href, top: window.scrollY, click: event };
  }, true);
  window.addEventListener('click', (event) => {
    // A link whose own handler cancelled it (the withdrawal form on the terms page) went nowhere.
    if (event.defaultPrevented && inPageClick?.click === event) inPageClick = null;
  });
  // Back, Forward and in-page links: note where the visitor was on the entry they leave. This runs
  // before the router hears of the step.
  window.addEventListener('popstate', () => {
    const leaving = shownEntry;
    if (leaving) {
      // The click only tells where an in-page link was followed from: that makes a new step, which has
      // no key yet. Back or Forward to a step that has one goes by the last scroll position.
      const newStep = typeof (window.history.state as { key?: unknown } | null)?.key !== 'string';
      const clicked = newStep && inPageClick?.entry === leaving && inPageClick.href === window.location.href ? inPageClick.top : undefined;
      rememberScroll(leaving, clicked ?? lastScrollY);
    }
    inPageClick = null;
    // A link to the address already shown keeps its step (and its key): that page stays on screen.
    shownEntry = keyCurrentEntry() === leaving ? leaving : null;
  });
  const onVisitorInput = (event: Event) => {
    // Holding Shift, Ctrl, Alt or the Windows/Cmd key does not move the page.
    if (event instanceof KeyboardEvent && (event.repeat || ['Shift', 'Control', 'Alt', 'Meta'].includes(event.key))) return;
    stopHolding?.();
  };
  for (const type of ['wheel', 'touchstart', 'pointerdown', 'keydown']) {
    window.addEventListener(type, onVisitorInput, { capture: true, passive: true });
  }
}

let tookOver = false;

/**
 * The site puts the scroll position back itself. The browser would do it as soon as the address
 * changes, on the page still on screen, before the page the visitor returns to has replaced it.
 * Before the tab leaves the site the browser's own restoring is switched back on, so a reload or
 * a return from another site is put back at once; the noted position then confirms it.
 */
export function takeOverScrollRestoration(currentEntryKey: () => string) {
  if (tookOver || typeof window === 'undefined' || !('scrollRestoration' in window.history)) return;
  tookOver = true;
  window.history.scrollRestoration = 'manual';
  window.addEventListener('pagehide', () => {
    rememberScroll(currentEntryKey());
    window.history.scrollRestoration = 'auto';
  });
  window.addEventListener('pageshow', (event) => {
    if (event.persisted) window.history.scrollRestoration = 'manual';
  });

  const navigation = performance.getEntriesByType('navigation')[0] as PerformanceNavigationTiming | undefined;
  const returning = navigation?.type === 'reload' || navigation?.type === 'back_forward';
  const spot = returning && !window.location.hash ? rememberedScroll(currentEntryKey()) : undefined;
  // A visitor who has moved the page while it was loading keeps their own position.
  if (spot === undefined || visitorMovedPage()) return;
  requestAnimationFrame(() => {
    if (!visitorMovedPage()) restoreScroll(spot.top, spot.height);
  });
}
