import React, { useEffect, useLayoutEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { RoomDrawing, between } from './drawing';
import LongWords from '../service/LongWords';
import type { Box, Room, Shot } from './types';
import { HEADER, useScene } from './useScene';

// The opening of the service pages: a room seen straight on, one half finished, the other half still bare
// with the title written on the wall. Scrolling finishes it: adhesive, tiles, paint and floorboards go on
// over the words, then what belongs in the room is set down. Where the scene stands still (useScene.ts)
// the room is finished from the start, with the title on its wall.

/** Phones and tablets held upright get a drawing of their own; a phone held sideways is too low for the scene. */
const TALL = '(max-aspect-ratio: 4/5)', LOW = '(max-height: 560px) and (min-aspect-ratio: 4/5)';
const CALM = '(prefers-reduced-motion: reduce)';

interface HalfRoomProps {
  room: Room;
  title: string;
  /** Under the title: a sentence, and the one that says what scrolling does. */
  lead: string;
  scroll: string;
  /** On the finished wall. */
  closing: string;
  consultation: string;
  /** What the page is about, for the contact form. The calculator has no prices for interiors. */
  service: 'badkamer' | 'wc' | 'binnen';
  alt: string;
}

/** Every word on its own, so a line can fade before the wall behind it is worked on. The role keeps it one sentence for VoiceOver. */
const words = (text: string) => <span role="text">{text.split(' ').map((word, index) => <React.Fragment key={index}>{index > 0 && ' '}<span data-word=""><LongWords text={word} /></span></React.Fragment>)}</span>;

const load = (src: string) => new Promise<HTMLImageElement>((resolve, reject) => {
  const image = new Image();
  const ready = () => resolve(image);
  image.onload = () => { image.decode().then(ready, ready); };
  image.onerror = () => reject(new Error(src));
  image.src = src;
});
/** The photo on the page the scene starts from. Without it there is nothing to finish. */
const arrived = (photo: HTMLImageElement) => new Promise<void>((resolve, reject) => {
  const check = () => (photo.naturalWidth ? resolve() : reject(new Error(photo.currentSrc)));
  if (photo.complete) check();
  else ['load', 'error'].forEach((event) => photo.addEventListener(event, check, { once: true }));
});
const pause = () => new Promise<void>((resolve) => { requestAnimationFrame(() => window.setTimeout(resolve)); });

/** The pictures of a shot, on the canvas's side ready to draw. */
async function loadPictures(folder: string, name: 'w' | 't', shot: Shot, small: boolean, wanted: () => boolean) {
  const file = (part: string) => load(`/media/ruimte/${folder}/${name}-${part}.avif`), size = small ? '-m' : '';
  const names = [...(shot.holes ?? []).map((hole) => hole.picture), ...shot.things.flatMap((thing) => [thing.picture, `${thing.picture}-schaduw`])];
  const [laid, coat, ...rest] = await Promise.all([file(`af${size}`), shot.tiles ? file('lijm') : undefined, file(`klaar${size}`), ...names.map(file)]);
  const [complete, ...pieces] = rest;
  // A first small draw of each brings it to the graphics card now, not halfway a scroll.
  const probe = document.createElement('canvas').getContext('2d');
  for (const picture of [laid, coat, complete, ...pieces]) {
    if (!picture || !wanted()) continue;
    await pause();
    probe?.drawImage(picture, 0, 0, 8, 8);
  }
  return { laid, coat, complete, pieces: Object.fromEntries(pieces.map((picture, index) => [names[index], picture])) };
}

export default function HalfRoom({ room, title, lead, scroll, closing, consultation, service, alt }: HalfRoomProps) {
  const { t } = useLanguage();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const progress = useRef(0);
  const redraw = useRef<() => void>(() => undefined);
  const refit = useRef<() => void>(() => undefined);

  const { still, stop } = useScene(section, stage, t, (at) => {
    progress.current = at;
    redraw.current();
  }, () => {
    // The words between the menu and the buttons, and the buttons on the screen. In the wide drawing the
    // words also end above the pipes in the wall: smaller when there are many of them.
    if (window.matchMedia(LOW).matches) return false;
    const board = stage.current!.getBoundingClientRect(), upright = window.matchMedia(TALL).matches, { wide } = room;
    const u = Math.max(board.width / wide.width, board.height / wide.height);
    const low = upright ? Infinity : (board.height - wide.height * u) * (wide.hold ?? 1) + wide.words.low * u + 12;
    for (let part = 1; part > 0.7; part -= 0.05) {
      stage.current!.style.setProperty('--fit', part.toFixed(2));
      const said = text.current!.getBoundingClientRect(), pressed = actions.current!.getBoundingClientRect();
      if (said.top - board.top >= HEADER - 4 && said.bottom + 10 <= pressed.top && said.bottom - board.top <= low
        && pressed.bottom <= board.bottom && text.current!.scrollWidth <= text.current!.clientWidth + 1) return true;
    }
    return false;
  });

  useEffect(() => {
    const surface = canvas.current, host = scene.current;
    if (still !== false || !surface || !host) return undefined;
    const upright = window.matchMedia(TALL);
    let alive = true, attempt = 0, drawing: RoomDrawing | null = null, shot = room.wide, lines: { word: HTMLElement; gone: number }[] = [];
    // The link under the first button goes when the floor below it is worked on.
    const second = actions.current?.querySelector<HTMLElement>('.st-link') ?? null;
    let linked = 1;

    const show = (element: HTMLElement | null, seen: number) => {
      if (!element) return;
      element.style.opacity = seen.toFixed(3);
      element.style.visibility = seen ? 'inherit' : 'hidden';
    };
    const draw = () => {
      const p = progress.current;
      drawing?.draw(p);
      const begun = drawing ? between(p, ...shot.start) : 0, ended = drawing ? between(p, ...shot.end) : 0;
      show(actions.current, 1 - begun);
      show(end.current, ended);
      show(second, drawing ? 1 - between(p, linked - 0.043, linked) : 1);
      lines.forEach(({ word, gone }) => { word.style.opacity = drawing ? (1 - between(p, gone - 0.043, gone)).toFixed(3) : ''; });
    };
    const fit = () => {
      if (!drawing) return;
      const w = host.clientWidth, h = host.clientHeight, ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.8e6 / (w * h)));
      const u = Math.max(w / shot.width, h / shot.height), y = (h - shot.height * u) * (shot.hold ?? 1);
      // On a narrow screen the wall with the words keeps two fifths of it.
      const x = Math.max((w - shot.width * u) * shot.keep, Math.min(0, w * 0.42 - shot.words.right * u));
      drawing.size(Math.round(w * ratio), Math.round(h * ratio), u * ratio, x * ratio, y * ratio);
      const origin = host.getBoundingClientRect(), rows = new Map<number, HTMLElement[]>();
      /** The point of the scroll at which the work reaches these words. */
      const reached = (words: HTMLElement[]) => {
        const boxes = words.map((word) => word.getBoundingClientRect()), { top, height } = boxes[0];
        const left = Math.min(...boxes.map((box) => box.left)), right = Math.max(...boxes.map((box) => box.right));
        const area: Box = [(left - origin.left - x) / u, (top - origin.top + height * 0.18 - y) / u, (right - left) / u, (height * 0.6) / u];
        return drawing!.reached(area);
      };
      // The closing words end above what hangs or stands there: smaller on a low screen, or when they are many.
      for (let part = 1; part > 0.6; part -= 0.05) {
        end.current?.style.setProperty('--part', part.toFixed(2));
        if (!end.current || end.current.getBoundingClientRect().bottom - origin.top <= y + shot.words.clear * u) break;
      }
      // The words fade just before the adhesive reaches the first of them: the two sentences together, and
      // the title from its last line up in one go, so no half title is left on the wall.
      text.current?.querySelectorAll<HTMLElement>('[data-word]').forEach((word) => {
        const top = Math.round(word.getBoundingClientRect().bottom / 6);
        rows.set(top, [...(rows.get(top) ?? []), word]);
      });
      const found = [...rows.entries()].sort(([a], [b]) => b - a).map(([, row]) => ({ row, heading: Boolean(row[0].closest('h1')), gone: reached(row) }));
      const titles = found.filter((line) => line.heading), sentences = found.filter((line) => !line.heading);
      const first = Math.min(...titles.map((line) => line.gone)), before = Math.min(first, ...sentences.map((line) => line.gone));
      lines = [
        ...titles.flatMap(({ row, gone }, index) => row.map((word) => ({ word, gone: Math.min(gone, first + index * 0.018) }))),
        ...sentences.flatMap(({ row }) => row.map((word) => ({ word, gone: before }))),
      ];
      linked = second ? reached([second]) : 1;
      draw();
    };
    const open = async () => {
      attempt += 1;
      const mine = attempt, wanted = () => alive && mine === attempt, tall = upright.matches, next = tall ? room.tall : room.wide;
      // After a turn of the screen: not the old drawing stretched over the new shape.
      drawing = null;
      surface.width = 0;
      delete surface.dataset.live;
      // The page stands first.
      await pause();
      if (!wanted()) return;
      const width = Math.max(host.clientWidth, (host.clientHeight * next.width) / next.height) * Math.min(window.devicePixelRatio || 1, 2);
      try {
        const [pictures] = await Promise.all([loadPictures(room.folder, tall ? 't' : 'w', next, !tall && width < 2100, wanted), arrived(host.querySelector('img')!), document.fonts.ready]);
        if (!wanted()) return;
        shot = next;
        drawing = new RoomDrawing(surface, next, pictures);
        surface.classList.toggle('ha-late', progress.current > 0.04);
        surface.dataset.live = '';
        fit();
      } catch {
        // A picture does not load. A visitor who is still at the top gets the finished room; for one who is
        // further on the page would shrink under them, so they keep the picture as it is.
        if (wanted() && progress.current < 0.05) stop();
      }
    };
    redraw.current = draw;
    refit.current = fit;
    const sized = new ResizeObserver(fit);
    sized.observe(host);
    upright.addEventListener('change', open);
    void open();
    const touched = [actions.current, end.current, second];
    return () => {
      alive = false;
      redraw.current = () => undefined;
      refit.current = () => undefined;
      sized.disconnect();
      upright.removeEventListener('change', open);
      delete surface.dataset.live;
      // Back to how the page stands without the scene.
      [...touched, ...lines.map(({ word }) => word)].forEach((element) => element?.removeAttribute('style'));
    };
  }, [room, still, stop]);
  // Other words, in another language or from the admin, are measured again; the drawing goes on.
  useLayoutEffect(() => refit.current(), [t]);

  const file = (part: string) => `/media/ruimte/${room.folder}/${part}`;
  const wide = (part: string) => `${file(`w-${part}-m`)}.avif 1920w, ${file(`w-${part}`)}.avif 2720w`;
  const now = still ? 'klaar' : 'start', across = 'max(100vw, 178vh)';
  // The numbers of the room, for styles.css; those of the upright drawing end in -tall.
  const place = (shot: Shot, end: string) => Object.fromEntries(
    Object.entries({ keep: shot.keep, hold: shot.hold, l: shot.words.left, t: shot.words.top, r: shot.words.right, foot: shot.words.foot, lines: shot.words.lines, clear: shot.words.clear, low: shot.words.low, under: shot.words.under, side: shot.words.side, note: shot.words.note })
      .filter(([, value]) => value !== undefined).map(([name, value]) => [`--${name}${end}`, value]),
  );
  const contact = `/contact?dienst=${service}`;
  const buttons = service === 'binnen'
    ? <Link to={contact} className="st-btn">{consultation} <span className="st-arrow" aria-hidden="true">↗</span></Link>
    : (
      <>
        <Link to="/configurator" className="st-btn">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
        <Link to={contact} className="st-link">{consultation} <span aria-hidden="true">↗</span></Link>
      </>
    );
  return (
    <section ref={section} className="ha" data-room={room.folder} aria-labelledby="half-title" style={{ '--screens': room.length, ...place(room.wide, ''), ...place(room.tall, '-tall') } as React.CSSProperties}>
      <div ref={stage} className="ha-stage">
        <div ref={scene} className="ha-scene">
          <picture>
            <source media={`${CALM} and ${TALL}`} type="image/avif" srcSet={`${file('t-klaar')}.avif`} />
            <source media={CALM} type="image/avif" srcSet={wide('klaar')} sizes={across} />
            <source media={`${CALM} and ${TALL}`} srcSet={`${file('t-klaar')}.webp`} />
            <source media={CALM} srcSet={`${file('w-klaar')}.webp`} />
            <source media={LOW} type="image/avif" srcSet={wide('klaar')} sizes={across} />
            <source media={LOW} srcSet={`${file('w-klaar')}.webp`} />
            <source media={TALL} type="image/avif" srcSet={`${file(`t-${now}`)}.avif`} />
            <source type="image/avif" srcSet={wide(now)} sizes={across} />
            <source media={TALL} srcSet={`${file(`t-${now}`)}.webp`} />
            <img src={`${file(`w-${now}`)}.webp`} alt={alt} width={2720} height={1530} fetchPriority="high" />
          </picture>
        </div>
        <div ref={text} className="ha-words">
          <h1 id="half-title" className="ha-title">{words(title)}</h1>
          <p className="ha-lead">{words(lead)}</p>
          <p className="ha-lead ha-scroll">
            {words(scroll)}
            <span data-word="" aria-hidden="true"><svg viewBox="0 0 22 22" width="22" height="22"><path d="M11 3v15.4M4.8 12.4 11 18.6l6.2-6.2" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></span>
          </p>
        </div>
        {!still && <canvas ref={canvas} aria-hidden="true" />}
        <div ref={actions} className="ha-actions">{buttons}</div>
        <div ref={end} className="ha-end">
          <p>{closing}</p>
          <div>{buttons}</div>
        </div>
        <p className="ha-note">{t('halfRoom.caption')}</p>
      </div>
    </section>
  );
}
