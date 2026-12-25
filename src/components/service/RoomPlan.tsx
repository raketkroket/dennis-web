import React from 'react';
import { roomSize } from './roomSize';

interface RoomPlanProps {
  /** Floor area in square metres. */
  area: number;
  /** What was chosen on top of the basic bathroom. */
  shower: boolean;
  heating: boolean;
  ceiling: boolean;
  /** Says what the drawing shows. */
  label: string;
  /** "{width}" and "{depth}" as text, with the unit. */
  width: string;
  depth: string;
}

type Name = 'bad' | 'toilet' | 'wastafel' | 'kruk' | 'plant' | 'mat';
/** Seen from above, in metres: the place of the middle of the thing, how wide it is, and its turn. */
interface Place { x: number; y: number; wide: number; turn?: number; shown?: boolean }

/** Height over width of each picture. */
const shapes: Record<Name, number> = { bad: 314 / 660, toilet: 269 / 190, wastafel: 210 / 460, kruk: 1, plant: 264 / 280, mat: 204 / 330 };
const names: Name[] = ['mat', 'plant', 'kruk', 'toilet', 'wastafel', 'bad'];

/** Where everything stands. A bath needs five square metres; a bath and a walk-in shower seven and a half. */
function furnish(area: number, shower: boolean): { places: Record<Name, Place>; cabin: { wide: number; deep: number; shown: boolean } } {
  const { width: w, depth: d } = roomSize(area);
  const bath = area >= 5 && (!shower || area >= 7.5), wet = shower || !bath;
  const cabin = { wide: shower ? Math.min(1.25, w - 1) : 0.9, deep: shower ? Math.min(1.1, d * 0.62) : 0.9, shown: wet };
  const toilet = 0.37, back = toilet * shapes.toilet;
  if (bath && !shower) {
    const long = Math.min(1.1, d - back - 0.45);
    return { cabin, places: {
      bad: { x: 0.12 + 0.84, y: 0.1 + 0.4, wide: 1.68 },
      wastafel: { x: w - (long * shapes.wastafel) / 2, y: 0.22 + long / 2, wide: long, turn: 90 },
      toilet: { x: w - 0.24 - toilet / 2, y: d - back / 2, wide: toilet, turn: 180 },
      mat: { x: 0.98, y: 0.92 + 0.28, wide: 0.86, shown: d > 1.9 },
      kruk: { x: 0.3, y: 1.12, wide: 0.36, shown: area >= 6 },
      plant: { x: w - 0.24 - toilet - 0.44, y: d - 0.36, wide: 0.56, shown: w > 2.55 },
    } };
  }
  if (bath) {
    const long = Math.min(1.2, d - 1.2);
    return { cabin, places: {
      bad: { x: w - 0.12 - 0.84, y: 0.1 + 0.4, wide: 1.68 },
      wastafel: { x: w - (long * shapes.wastafel) / 2, y: d - 0.16 - long / 2, wide: long, turn: 90 },
      toilet: { x: 1.38, y: d - back / 2, wide: toilet, turn: 180 },
      mat: { x: cabin.wide / 2, y: cabin.deep + 0.36, wide: 0.82, shown: d > 2.3 },
      kruk: { x: w - 1.95, y: 1.06, wide: 0.36, shown: area >= 8.5 },
      plant: { x: 1.38 + 0.6, y: d - 0.36, wide: 0.56 },
    } };
  }
  const long = Math.min(1.2, w - cabin.wide - 0.18);
  return { cabin, places: {
    bad: { x: 1, y: 0.5, wide: 1.68, shown: false },
    wastafel: { x: w - 0.08 - long / 2, y: (long * shapes.wastafel) / 2, wide: long },
    toilet: { x: w - 0.24 - toilet / 2, y: d - back / 2, wide: toilet, turn: 180 },
    mat: { x: cabin.wide / 2, y: cabin.deep + 0.34, wide: 0.78, shown: d > 1.9 },
    kruk: { x: 1.3, y: d - 0.3, wide: 0.34, shown: w > 2.4 },
    plant: { x: 1.4, y: 1.2, wide: 0.5, shown: false },
  } };
}

/** The heating cable, to and fro from the left wall. */
function cable(width: number, depth: number) {
  const edge = 0.16, rows = Math.max(2, Math.round((depth - 2 * edge) / 0.2)), gap = (depth - 2 * edge) / rows, turn = gap / 2;
  let path = `M0 ${edge}`;
  for (let row = 0; row <= rows; row += 1) {
    const out = row % 2 === 0;
    path += `H${out ? width - edge - turn : edge + turn}`;
    if (row < rows) path += `a${turn} ${turn} 0 0 ${out ? 1 : 0} 0 ${gap}`;
  }
  return path;
}

// A bathroom from above, at scale, that grows and refurnishes itself with the answers beside it. All sizes
// are metres; --m says how long one is on this screen. It is a picture for whoever sees it: the answers
// and the amounts are in the form.
export default function RoomPlan({ area, shower, heating, ceiling, label, width, depth }: RoomPlanProps) {
  const { width: w, depth: d } = roomSize(area);
  const { places, cabin } = furnish(area, shower);
  const lamps = { across: w > 2.7 ? 3 : 2, down: d > 1.8 ? 2 : 1 };
  const lights = (kind: 'glow' | 'spots') => (
    <span className={`rp-lamps rp-${kind}`} data-on={ceiling || undefined} style={{ gridTemplateColumns: `repeat(${lamps.across}, 1fr)` }}>
      {Array.from({ length: lamps.across * lamps.down }, (_, index) => <i key={index} />)}
    </span>
  );
  // The price of the heating goes up to about six square metres, so that is how much of the floor gets it.
  const heated = Math.min(1, Math.sqrt(6 / area));

  return (
    <div className="rp" role="img" aria-label={label}>
      <div className="rp-room" style={{ '--w': w, '--d': d } as React.CSSProperties}>
        <span className="rp-wall" data-niche={shower || undefined} />
        <span className="rp-floor" />
        <svg className="rp-cable" data-on={heating || undefined} viewBox={`0 0 ${w * heated} ${d * heated}`} style={{ width: `${heated * 100}%` }} aria-hidden="true"><path d={cable(w * heated, d * heated)} pathLength={1} /></svg>
        <span className="rp-light" />
        {lights('glow')}
        <span className="rp-cabin" data-kind={shower ? 'open' : 'tray'} data-shown={cabin.shown || undefined} style={{ '--w': cabin.wide, '--d': cabin.deep } as React.CSSProperties}><i /><b /></span>
        {names.map((name) => {
          const { x, y, wide, turn = 0, shown = true } = places[name];
          return (
            <picture key={name} className="rp-thing" data-name={name} data-shown={shown || undefined} style={{ '--x': x, '--y': y, '--wide': wide, '--high': wide * shapes[name], '--turn': `${turn}deg` } as React.CSSProperties}>
              <source type="image/avif" srcSet={`/media/diensten/plan/${name}.avif`} />
              <img src={`/media/diensten/plan/${name}.webp`} alt="" decoding="async" />
            </picture>
          );
        })}
        {lights('spots')}
        <span className="rp-size rp-size-w"><b>{width}</b></span>
        <span className="rp-size rp-size-d"><b>{depth}</b></span>
      </div>
    </div>
  );
}
