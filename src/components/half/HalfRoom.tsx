import React, { useEffect, useRef } from 'react';
import { Link } from 'react-router-dom';
import { useLanguage } from '../../i18n/useLanguage';
import { RoomDrawing, between } from './drawing';
import type { Box, Room, Shot } from './types';
import { HEADER, useScene } from './useScene';

// The opening of the service pages: a room seen straight on, one half finished, the other half still bare
// with the title written on the wall. Scrolling finishes it: adhesive, tiles, paint and floorboards go on
// over the words, then what belongs in the room is set down. Where the scene stands still (useScene.ts)
// the room is finished from the start, with the title on its wall.

/** Phones and tablets held upright get a drawing of their own. */
const TALL = '(max-aspect-ratio: 4/5)';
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
  caption: string;
  alt: string;
}

/** Every word on its own, so a line can fade before the wall behind it is worked on. */
const words = (text: string) => text.split(' ').map((word, index) => <React.Fragment key={index}>{index > 0 && ' '}<span>{word}</span></React.Fragment>);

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

export default function HalfRoom({ room, title, lead, scroll, closing, consultation, caption, alt }: HalfRoomProps) {
  const { t } = useLanguage();
  const section = useRef<HTMLElement>(null);
  const stage = useRef<HTMLDivElement>(null);
  const scene = useRef<HTMLDivElement>(null);
  const canvas = useRef<HTMLCanvasElement>(null);
  const text = useRef<HTMLDivElement>(null);
  const actions = useRef<HTMLDivElement>(null);
  const end = useRef<HTMLDivElement>(null);
  const note = useRef<HTMLParagraphElement>(null);
  const progress = useRef(0);
  const redraw = useRef<() => void>(() => undefined);

  const { still, stop } = useScene(section, stage, t, (at) => {
    progress.current = at;
    redraw.current();
  }, () => {
    // The words between the menu and the buttons, and the buttons on the screen. In the wide drawing the
    // words also end above the pipes in the wall: smaller when there are many of them. A phone held
    // sideways is too low for it.
    const board = stage.current!.getBoundingClientRect(), upright = window.matchMedia(TALL).matches, { wide } = room;
    if (!upright && board.height < 500) return false;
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

    const show = (element: HTMLElement | null, seen: number) => {
      if (!element) return;
      element.style.opacity = seen.toFixed(3);
      element.style.visibility = seen ? 'visible' : 'hidden';
    };
    const draw = () => {
      const p = progress.current;
      drawing?.draw(p);
      const begun = drawing ? between(p, ...shot.start) : 0, ended = drawing ? between(p, ...shot.end) : 0;
      show(actions.current, 1 - begun);
      show(end.current, ended);
      show(note.current, upright.matches ? 1 - begun : 1);
      lines.forEach(({ word, gone }) => { word.style.opacity = drawing ? (1 - between(p, gone - 0.043, gone)).toFixed(3) : ''; });
    };
    const fit = () => {
      if (!drawing) return;
      const w = host.clientWidth, h = host.clientHeight, ratio = Math.min(window.devicePixelRatio || 1, 2, Math.sqrt(3.8e6 / (w * h)));
      const u = Math.max(w / shot.width, h / shot.height), x = (w - shot.width * u) * shot.keep, y = (h - shot.height * u) * (shot.hold ?? 1);
      drawing.size(Math.round(w * ratio), Math.round(h * ratio), u * ratio, x * ratio, y * ratio);
      const origin = host.getBoundingClientRect(), rows = new Map<number, HTMLElement[]>();
      // The closing words end above what hangs or stands there: smaller on a low screen, or when they are many.
      for (let part = 1; part > 0.6; part -= 0.05) {
        end.current?.style.setProperty('--part', part.toFixed(2));
        if (!end.current || end.current.getBoundingClientRect().bottom - origin.top <= y + shot.words.clear * u) break;
      }
      // A line fades as a whole, just before the adhesive reaches the first of its words.
      text.current?.querySelectorAll('span').forEach((word) => {
        const top = Math.round(word.getBoundingClientRect().bottom / 6);
        rows.set(top, [...(rows.get(top) ?? []), word]);
      });
      lines = [...rows.values()].flatMap((row) => {
        const boxes = row.map((word) => word.getBoundingClientRect());
        const left = Math.min(...boxes.map((box) => box.left)), right = Math.max(...boxes.map((box) => box.right)), { top, height } = boxes[0];
        const area: Box = [(left - origin.left - x) / u, (top - origin.top + height * 0.18 - y) / u, (right - left) / u, (height * 0.6) / u];
        const gone = drawing!.reached(area);
        return row.map((word) => ({ word, gone }));
      });
      draw();
    };
    const open = async () => {
      attempt += 1;
      const mine = attempt, wanted = () => alive && mine === attempt, tall = upright.matches, next = tall ? room.tall : room.wide;
      drawing = null;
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
    const sized = new ResizeObserver(fit);
    sized.observe(host);
    upright.addEventListener('change', open);
    void open();
    const touched = [actions.current, end.current, note.current];
    return () => {
      alive = false;
      redraw.current = () => undefined;
      sized.disconnect();
      upright.removeEventListener('change', open);
      delete surface.dataset.live;
      // Back to how the page stands without the scene.
      [...touched, ...lines.map(({ word }) => word)].forEach((element) => element?.removeAttribute('style'));
    };
  }, [room, still, stop, t]);

  const file = (part: string) => `/media/ruimte/${room.folder}/${part}`;
  const wide = (part: string) => `${file(`w-${part}-m`)}.avif 1920w, ${file(`w-${part}`)}.avif 2720w`;
  const now = still ? 'klaar' : 'start', across = 'max(100vw, 178vh)';
  // The numbers of the room, for styles.css; those of the upright drawing end in -tall.
  const place = (shot: Shot, end: string) => Object.fromEntries(
    Object.entries({ keep: shot.keep, hold: shot.hold, l: shot.words.left, t: shot.words.top, r: shot.words.right, foot: shot.words.foot, lines: shot.words.lines, clear: shot.words.clear, low: shot.words.low, under: shot.words.under, side: shot.words.side, note: shot.words.note })
      .filter(([, value]) => value !== undefined).map(([name, value]) => [`--${name}${end}`, value]),
  );
  const buttons = (
    <>
      <Link to="/configurator" className="st-btn">{t('studio.heroCta')} <span className="st-arrow" aria-hidden="true">↗</span></Link>
      <Link to="/contact" className="st-link">{consultation} <span aria-hidden="true">↗</span></Link>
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
            <span aria-hidden="true"><svg viewBox="0 0 22 22" width="22" height="22"><path d="M11 3v15.4M4.8 12.4 11 18.6l6.2-6.2" fill="none" stroke="currentColor" strokeWidth="1.4" /></svg></span>
          </p>
        </div>
        {!still && <canvas ref={canvas} aria-hidden="true" />}
        <div ref={actions} className="ha-actions">{buttons}</div>
        <div ref={end} className="ha-end">
          <p>{closing}</p>
          <div>{buttons}</div>
        </div>
        <p ref={note} className="ha-note">{caption}</p>
      </div>
    </section>
  );
}
