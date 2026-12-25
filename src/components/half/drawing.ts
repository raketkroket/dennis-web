import { around, grow, overlaps, rough } from './shapes';
import type { Box, Fade, Paint, Part, Point, Shape, Shot, Thing, Tile } from './types';

// Draws a room that finishes itself, on a canvas over the picture of the half that is still bare. Every
// tile, stroke of paint and floorboard shows a piece of the picture of the finished room; what has
// landed stays on a layer of its own, so a frame only draws what is on the move.

/** `laid`: everything on the wall and the floor; `complete`: with all that is set down; `coat`: the adhesive. */
export interface Pictures { laid: CanvasImageSource; complete: CanvasImageSource; coat?: CanvasImageSource; pieces: Record<string, HTMLImageElement> }

type Context = CanvasRenderingContext2D;
/** One piece of work between two points of the scroll (0 to 1): on the move, and as it stays. */
interface Step { from: number; to: number; move: (c: Context, done: number) => void; put: (c: Context) => void }

const clamp = (value: number) => Math.min(1, Math.max(0, value));
export const between = (p: number, from: number, to: number) => clamp((p - from) / (to - from));
const mix = (a: number, b: number, t: number) => a + (b - a) * t;
const landing = (t: number) => 1 - (1 - t) ** 3;
const both = (t: number) => (t < 0.5 ? 4 * t * t * t : 1 - (2 - 2 * t) ** 3 / 2);

/** Shares of the work: a tile's way to the wall, how long before it the adhesive goes on, and how long that takes. */
const LIFE = 0.15, LEAD = 0.085, STROKE = 0.075;
const BOARD = 0.07, DRYING = 0.14;
/** Ahead of the front of a stroke of paint: how far, and how much it covers there. */
const THIN = [[11, 0.22], [7.5, 0.3], [4, 0.42]] as const;
/** How far off the wall or the floor a tile starts. */
const CARRY = { wall: [16, 40], floor: [12, -46], side: [34, 14] } as const;

const trace = (c: Context, shape: Shape) => {
  c.beginPath();
  shape.forEach(([x, y], index) => (index ? c.lineTo(x, y) : c.moveTo(x, y)));
  c.closePath();
};

/** Holds what has landed. Scrolling back starts it over. */
class Layer {
  readonly surface = document.createElement('canvas');
  private readonly context = this.surface.getContext('2d')!;
  private readonly steps: Step[];
  private count = 0;

  constructor(steps: Step[]) { this.steps = [...steps].sort((a, b) => a.to - b.to); }

  size(width: number, height: number, view: DOMMatrix2DInit) {
    this.surface.width = width;
    this.surface.height = height;
    this.context.setTransform(view);
    this.count = 0;
  }

  upTo(p: number) {
    if (this.count && this.steps[this.count - 1].to > p) {
      this.context.save();
      this.context.resetTransform();
      this.context.clearRect(0, 0, this.surface.width, this.surface.height);
      this.context.restore();
      this.count = 0;
    }
    while (this.count < this.steps.length && this.steps[this.count].to <= p) this.steps[this.count++].put(this.context);
  }
}

export class RoomDrawing {
  private readonly surface: HTMLCanvasElement;
  private readonly shot: Shot;
  private readonly pictures: Pictures;
  private readonly context: Context;
  private readonly coats: Step[];
  private readonly steps: Step[];
  private readonly under: Layer;
  private readonly over: Layer;
  /** Before the first of these there is nothing to draw, after the last one nothing changes any more. */
  private readonly first: number;
  private readonly last: Thing;
  private view: DOMMatrix2DInit = {};
  private zoom = 1;

  constructor(surface: HTMLCanvasElement, shot: Shot, pictures: Pictures) {
    this.surface = surface;
    this.shot = shot;
    this.pictures = pictures;
    this.context = surface.getContext('2d')!;
    const { tiles = [], fades = [], parts = [], paint, boards } = shot;
    this.coats = tiles.map((tile) => this.coat(tile));
    this.steps = [
      ...fades.map((fade) => this.fade(fade)),
      ...tiles.map((tile) => this.tile(tile)),
      ...(paint ? paint.edges.slice(1).map((_, index) => this.stroke(paint, index)) : []),
      ...(boards ? boards.shapes.map((flat, index) => this.board(flat, mix(boards.from, boards.to, index / (boards.shapes.length - 1)))) : []),
      ...parts.map((item) => this.part(item)),
    ];
    const placed = Math.max(...this.steps.map((step) => step.to));
    // Once everything has its place the picture itself comes over the pieces, without their seams.
    const whole = (c: Context) => c.drawImage(this.pictures.laid, 0, 0, shot.width, shot.height);
    this.steps.push({ from: placed, to: placed + 0.025, move: (c, done) => { c.globalAlpha = done; whole(c); }, put: whole });
    this.under = new Layer(this.coats);
    this.over = new Layer(this.steps);
    this.first = Math.min(...this.coats.map((step) => step.from), ...this.steps.map((step) => step.from));
    this.last = shot.things.reduce((a, b) => (b.to > a.to ? b : a));
  }

  /** `scale`: canvas points for one unit of the drawing; `x`, `y`: where the drawing starts on the canvas. */
  size(width: number, height: number, scale: number, x: number, y: number) {
    this.surface.width = width;
    this.surface.height = height;
    this.zoom = scale;
    this.view = { a: scale, b: 0, c: 0, d: scale, e: x, f: y };
    this.under.size(width, height, this.view);
    this.over.size(width, height, this.view);
  }

  draw(p: number) {
    const { context: c, shot } = this;
    c.resetTransform();
    c.globalAlpha = 1;
    c.clearRect(0, 0, this.surface.width, this.surface.height);
    if (p <= this.first) return;
    const complete = between(p, mix(this.last.from, this.last.to, 0.72), this.last.to);
    if (complete < 1) {
      for (const [layer, steps] of [[this.under, this.coats], [this.over, this.steps]] as const) {
        layer.upTo(p);
        c.resetTransform();
        c.drawImage(layer.surface, 0, 0);
        c.setTransform(this.view);
        for (const step of steps) {
          if (p <= step.from || p >= step.to) continue;
          c.save();
          step.move(c, between(p, step.from, step.to));
          c.restore();
        }
      }
      for (const thing of shot.things) this.thing(c, thing, between(p, thing.from, thing.to));
    }
    c.setTransform(this.view);
    c.globalAlpha = complete;
    if (complete) c.drawImage(this.pictures.complete, 0, 0, shot.width, shot.height);
    c.globalAlpha = 1;
  }

  /** The point of the scroll at which the adhesive reaches this part of the wall; 1 when none does. */
  reached(box: Box) {
    return Math.min(1, ...(this.shot.tiles ?? []).filter((tile) => overlaps(around(tile.shape, 17), box)).map((tile) => this.time(tile.at - LEAD)));
  }

  /** From a share of the work to a point of the scroll. */
  private time(share: number) { return mix(this.shot.work[0], this.shot.work[1], share); }

  /** A piece of one of the pictures, within a shape. */
  private show(c: Context, picture: CanvasImageSource, shape: Shape) {
    const { width, height } = this.shot, k = (picture as HTMLImageElement).naturalWidth / width;
    const [left, top, w, h] = around(shape, 1.2), x = Math.max(0, left), y = Math.max(0, top);
    const wide = Math.min(width, left + w) - x, high = Math.min(height, top + h) - y;
    if (wide <= 0 || high <= 0) return;
    c.save();
    trace(c, shape);
    c.clip();
    c.drawImage(picture, x * k, y * k, wide * k, high * k, x, y, wide, high);
    c.restore();
  }

  private shade(c: Context, shape: Shape, strength: number, blur: number, x: number, y: number) {
    const { zoom } = this;
    c.save();
    c.globalAlpha = strength;
    c.shadowColor = 'rgb(38, 30, 22)';
    c.shadowBlur = blur * zoom;
    c.shadowOffsetX = x * zoom;
    c.shadowOffsetY = y * zoom;
    c.fillStyle = 'rgb(120, 110, 98)';
    trace(c, shape);
    c.fill();
    c.restore();
  }

  /** The holes in this shape, as they look without the pipes. */
  private holes(c: Context, shape: Shape) {
    const box = around(shape);
    for (const hole of this.shot.holes ?? []) {
      if (!overlaps(box, hole.at)) continue;
      c.save();
      trace(c, shape);
      c.clip();
      c.drawImage(this.pictures.pieces[hole.picture], ...hole.at);
      c.restore();
    }
  }

  /** Adhesive with an uneven edge, combed on from right to left. */
  private coat({ at, shape, on }: Tile): Step {
    const { shot, pictures } = this, outline = rough(shape, 15, Math.round(at * 1e4) + 7);
    const [x, y, w, h] = around(outline, 4);
    const spread = (c: Context, part: number) => {
      c.save();
      c.beginPath();
      c.rect(x + w * (1 - part), y, w * part, h);
      c.clip();
      trace(c, shot.bare);
      c.clip();
      if (shot.surfaces?.[on]) {
        trace(c, shot.surfaces[on]!);
        c.clip();
      }
      c.shadowColor = 'rgb(46 38 30 / .55)';
      c.shadowBlur = 3 * this.zoom;
      c.shadowOffsetX = 1.2 * this.zoom;
      c.shadowOffsetY = 1.8 * this.zoom;
      c.fillStyle = '#a9a7a3';
      trace(c, outline);
      c.fill();
      c.shadowColor = 'transparent';
      this.show(c, pictures.coat!, outline);
      c.restore();
    };
    return { from: this.time(at - LEAD), to: this.time(at - LEAD + STROKE), move: (c, done) => spread(c, both(done)), put: (c) => spread(c, 1) };
  }

  /** A tile comes from in front of its place, tilts the light off its edge and is pressed on over the pipes. */
  private tile({ at, shape, on }: Tile): Step {
    const { shot, pictures } = this, box = around(shape);
    // A thin strip along the ceiling comes from close by, so it does not hang loose in front of the wall.
    const cx = box[0] + box[2] / 2, cy = box[1] + box[3] / 2, far = on === 'wall' ? Math.min(1, box[3] / 120) : 1, [dx, dy] = CARRY[on].map((each) => each * far);
    const pipes = (shot.holes ?? []).flatMap((hole) => hole.pipes ?? []).filter((pipe) => overlaps(box, pipe));
    // A tile with holes is there at once: half see-through, the holes laid over it would show as a patch.
    const whole = (shot.holes ?? []).some((hole) => overlaps(box, hole.at));
    return {
      from: this.time(at),
      to: this.time(at + LIFE),
      move: (c, done) => {
        const near = both(clamp((done - 0.06) / 0.94)), off = 1 - near, seen = whole ? 1 : clamp(done / 0.05), size = 1 + 0.1 * far * off, thick = Math.min(1, off * 5);
        c.save();
        c.translate(dx * off + cx, dy * off + cy);
        c.scale(size, size);
        c.translate(-cx, -cy);
        this.shade(c, shape, seen * Math.min(1, off * 4 + 0.12) * 0.46, 4 + 30 * far * off, 1 + 12 * far * off, 2.4 + 30 * far * off);
        c.globalAlpha = seen;
        if (on !== 'side') {
          c.save();
          if (on === 'floor') c.translate(0, 3 * thick);
          else c.translate((shot.eye[0] - cx) * 0.0048 * thick, (shot.eye[1] - cy) * 0.0048 * thick);
          c.fillStyle = '#8b8379';
          trace(c, shape);
          c.fill();
          c.restore();
        }
        this.show(c, pictures.laid, shape);
        if (near < 0.995) this.holes(c, shape);
        c.restore();
        // The pipe ends come through the holes as the tile reaches the wall.
        const through = between(near, 0.72, 0.96);
        if (!through) return;
        c.globalAlpha = through;
        trace(c, shape);
        c.clip();
        pipes.forEach(([x, y, w, h]) => this.show(c, pictures.laid, [[x, y], [x + w, y], [x + w, y + h], [x, y + h]]));
      },
      put: (c) => {
        this.show(c, pictures.laid, shape);
        c.save();
        c.globalCompositeOperation = 'destination-over';
        trace(c, shot.bare);
        c.clip();
        this.shade(c, shape, 0.34, 5, 0.5, 2);
        c.restore();
      },
    };
  }

  private fade({ at, shape }: Fade): Step {
    return {
      from: this.time(at),
      to: this.time(at + LIFE),
      move: (c, done) => {
        c.globalAlpha = clamp(done / 0.8);
        this.show(c, this.pictures.laid, shape);
      },
      put: (c) => this.show(c, this.pictures.laid, shape),
    };
  }

  /** One stroke with the roller: wet at first, then it dries to its own colour. */
  private stroke(paint: Paint, index: number): Step {
    const { shot, pictures } = this, { wall, edges, head, foot, lines, step, time } = paint;
    const right = edges[index] + (index ? 5 : 0), left = edges[index + 1], start = edges[0];
    const level = (x: number, y: number) => (lines ? lines[1] + ((y - lines[1]) * (lines[0] - x)) / (lines[0] - start) : y);
    let seed = 11 + index * 17;
    const chance = () => { seed = (seed * 16807) % 2147483647; return seed / 2147483647 - 0.5; };
    const side = Array.from({ length: Math.ceil((shot.height + 60) / 7) }, () => chance() * 1.6);
    // The roller's front: a slow wave with the nap of the roller on it.
    const nap = Array.from({ length: Math.ceil((right - left) / 1.5) + 1 }, (_, i) => Math.sin(i / 9 + index) * 0.7 + chance() * 1.3);
    const region = (y: number): Shape => {
      const bottom = level(left, y), shape: Point[] = [[right, -60], [left, -60]];
      side.forEach((offset, i) => { const at = -60 + i * 7; if (at > -60 && at < bottom - 4) shape.push([left + offset, at]); });
      nap.forEach((offset, i) => { const x = Math.min(right, left + i * 1.5); shape.push([x, level(x, y) + offset]); });
      return shape;
    };
    const cover = (c: Context, y: number, wet: number) => {
      const shape = region(y), front = level((left + right) / 2, y);
      c.save();
      trace(c, wall);
      c.clip();
      // The last of the paint lies thinner.
      if (wet === 1) {
        for (const [ahead, dense] of THIN) {
          c.globalAlpha = dense;
          this.show(c, pictures.laid, region(y + ahead));
        }
        c.globalAlpha = 1;
      }
      this.show(c, pictures.laid, shape);
      this.holes(c, shape);
      if (wet) {
        const sheen = c.createLinearGradient(0, front - 380, 0, front);
        sheen.addColorStop(0, `rgb(44 37 30 / ${0.05 * wet})`);
        sheen.addColorStop(0.75, `rgb(44 37 30 / ${0.12 * wet})`);
        sheen.addColorStop(1, `rgb(44 37 30 / ${0.2 * wet})`);
        c.fillStyle = sheen;
        trace(c, shape);
        c.fill();
      }
      c.restore();
    };
    const from = paint.at + index * step, share = time / (time + DRYING);
    return {
      from: this.time(from),
      to: this.time(from + time + DRYING),
      move: (c, done) => {
        const down = clamp(done / share);
        cover(c, mix(head, foot + 8, mix(down, both(down), 0.45)), 1 - between(done, share, 1));
      },
      put: (c) => cover(c, foot + 8, 0),
    };
  }

  /** A floorboard is laid down from above, with a little shadow under it until it lies flat. */
  private board(flat: readonly number[], at: number): Step {
    const { pictures } = this, shape: Point[] = [];
    for (let i = 0; i < flat.length; i += 2) shape.push([flat[i], flat[i + 1]]);
    const box = around(shape), depth = (box[1] + box[3] / 2) / this.shot.height, seam = grow(shape, 0.35);
    return {
      from: this.time(at),
      to: this.time(at + BOARD),
      move: (c, done) => {
        const off = 1 - both(clamp((done - 0.05) / 0.95)), high = 42 * off * depth, seen = clamp(done / 0.18);
        // Soft and faint: a few boards are on their way at once, and their shadows lie over each other.
        this.shade(c, shape, 0.2 * seen * Math.min(1, off * 4 + 0.1), (2 + 16 * off) * depth, 4 * off, 4 * off + 1.5);
        c.globalAlpha = seen;
        c.translate(9 * off, -high);
        c.save();
        c.translate(0, 3 * depth * Math.min(1, off * 6));
        c.fillStyle = '#8f7f6b';
        trace(c, shape);
        c.fill();
        c.restore();
        this.show(c, pictures.laid, shape);
      },
      put: (c) => this.show(c, pictures.laid, seam),
    };
  }

  /** The skirting board and the socket. */
  private part({ from, to, shape, shift, covers }: Part): Step {
    const { pictures, shot } = this, hole = shot.holes?.find((item) => item.picture === covers);
    return {
      from,
      to,
      move: (c, done) => {
        const off = 1 - both(clamp((done - 0.06) / 0.94)), seen = clamp(done / 0.16);
        c.translate(shift[0] * off, shift[1] * off);
        this.shade(c, shape, seen * Math.min(1, off * 4 + 0.1) * 0.4, 3 + 14 * off, 1 + 5 * off, 2 + 14 * off);
        c.globalAlpha = seen;
        this.show(c, pictures.laid, shape);
      },
      put: (c) => {
        this.show(c, pictures.laid, shape);
        // With the socket on it the hole is gone, and so is what was drawn around it.
        if (hole) this.show(c, pictures.laid, [[hole.at[0], hole.at[1]], [hole.at[0] + hole.at[2], hole.at[1]], [hole.at[0] + hole.at[2], hole.at[1] + hole.at[3]], [hole.at[0], hole.at[1] + hole.at[3]]]);
      },
    };
  }

  private thing(c: Context, { picture, at: [x, y, w, h], drop, mirror }: Thing, done: number) {
    if (!done) return;
    const { pieces, complete } = this.pictures;
    c.save();
    if (mirror) {
      c.save();
      c.beginPath();
      c.ellipse(...mirror, 0, 0, Math.PI * 2);
      c.clip();
      c.globalAlpha = between(done, 0.05, 0.5);
      c.drawImage(complete, 0, 0, this.shot.width, this.shot.height);
      c.restore();
    }
    c.globalAlpha = between(done, 0.1, 1);
    c.drawImage(pieces[`${picture}-schaduw`], x, y, w, h);
    c.globalAlpha = between(done, 0, 0.04);
    c.drawImage(pieces[picture], x, y - drop * (1 - landing(done)), w, h);
    c.restore();
  }
}
