import type { Box, Shape, Tile } from './types';

/** A straight block: left, right, top, bottom. */
export const block = (left: number, right: number, top: number, bottom: number): Shape => [[left, top], [right, top], [right, bottom], [left, bottom]];

/** A row of wall tiles, one `step` after the other. */
export const row = (at: number, step: number, top: number, bottom: number, ...columns: [number, number][]): Tile[] =>
  columns.map(([left, right], index) => ({ at: at + index * step, shape: block(left, right, top, bottom), on: 'wall' }));

/** The smallest box around a shape. */
export function around(shape: Shape, margin = 0): Box {
  const xs = shape.map(([x]) => x), ys = shape.map(([, y]) => y);
  const x = Math.min(...xs) - margin, y = Math.min(...ys) - margin;
  return [x, y, Math.max(...xs) + margin - x, Math.max(...ys) + margin - y];
}

export const overlaps = (a: Box, b: Box) => a[0] < b[0] + b[2] && a[0] + a[2] > b[0] && a[1] < b[1] + b[3] && a[1] + a[3] > b[1];

/** The same shape, a little larger. */
export function grow(shape: Shape, by: number): Shape {
  const cx = shape.reduce((sum, [x]) => sum + x, 0) / shape.length, cy = shape.reduce((sum, [, y]) => sum + y, 0) / shape.length;
  return shape.map(([x, y]) => {
    const far = Math.hypot(x - cx, y - cy) || 1;
    return [x + ((x - cx) / far) * by, y + ((y - cy) / far) * by];
  });
}

/** The uneven outline of a coat of adhesive around a tile. The same `seed` gives the same outline. */
export function rough(shape: Shape, by: number, seed: number): Shape {
  let state = seed, drift = 0;
  const chance = () => { state = (state * 16807) % 2147483647; return state / 2147483647; };
  return shape.flatMap(([ax, ay], index) => {
    const [bx, by2] = shape[(index + 1) % shape.length], length = Math.hypot(bx - ax, by2 - ay), steps = Math.max(1, Math.round(length / 6));
    const nx = (by2 - ay) / length, ny = -(bx - ax) / length;
    return Array.from({ length: steps + 1 }, (_, i) => {
      drift = drift * 0.72 + (chance() - 0.5) * 5.4;
      const out = by + drift + (chance() > 0.93 ? 3 : 0), at = i / steps;
      return [ax + (bx - ax) * at + nx * out, ay + (by2 - ay) * at + ny * out] as const;
    });
  });
}
