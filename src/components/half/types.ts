// How a room that finishes itself is described. All positions are in the units of its own drawing
// (`width` by `height`), so one description fits every screen.

export type Point = readonly [number, number];
export type Shape = readonly Point[];
export type Box = readonly [x: number, y: number, width: number, height: number];

/** Where a piece goes, which decides how it is carried there: from in front of the wall, from above the floor. */
export type Surface = 'wall' | 'side' | 'floor';

/** A tile: the moment it comes (0 to 1 of the work), its outline and where it is pressed on. */
export interface Tile { at: number; shape: Shape; on: Surface }
/** A strip of wall that has no tiles of its own and only changes with the rest. */
export interface Fade { at: number; shape: Shape }
/** The wall that is painted, in strokes from the top down: their sides from right to left, and where a stroke starts and ends at the right side. */
export interface Paint {
  wall: Shape;
  edges: readonly number[];
  head: number;
  foot: number;
  /** The point the wall's level lines run to; without it the wall is seen straight on. */
  lines?: Point;
  /** When the first stroke comes, how long after it each next one, and how long a stroke takes. */
  at: number;
  step: number;
  time: number;
}
/** Something flat that is pressed on once the work is done, between two points of the scroll; it can cover a hole. */
export interface Part { from: number; to: number; shape: Shape; shift: Point; covers?: string }

/** A pipe end or a box in the wall: the picture of the hole in its place, and the pipes that come through it. */
export interface Hole { picture: string; at: Box; pipes?: readonly Box[] }

/** Something that is set down at the end: its picture and its shadow, between `from` and `to` of the whole scroll. */
export interface Thing {
  picture: string;
  at: Box;
  drop: number;
  from: number;
  to: number;
  /** A mirror (centre and radii) in which this thing shows. */
  mirror?: readonly [number, number, number, number];
}

export interface Shot {
  width: number;
  height: number;
  /** What stays in view on a screen of another shape: 0 is the left side of the picture, 1 the right side. */
  keep: number;
  /** The same for its height: 0 is the top, 1 the bottom, which is what stays unless this says otherwise. */
  hold?: number;
  /** The point all lines of the room run to. */
  eye: Point;
  /** What is not finished yet, and each surface in it: no adhesive or shadow falls outside these. */
  bare: Shape;
  surfaces?: Partial<Record<Surface, Shape>>;
  tiles?: readonly Tile[];
  fades?: readonly Fade[];
  paint?: Paint;
  /** Floorboards in the order they are laid, as x, y, x, y… each, and when the first and the last one come. */
  boards?: { shapes: readonly (readonly number[])[]; from: number; to: number };
  parts?: readonly Part[];
  holes?: readonly Hole[];
  things: readonly Thing[];
  /**
   * The words on the wall: left, top and right side, the space below the buttons and how many lines the
   * title takes. `low` is the lowest point of the words while the room is bare, above the pipes. In the
   * finished room they end above `clear`, where something hangs or stands; on a tall screen the title ends
   * above `under`, and what follows stays left of `side`. The caption stays left of `note`.
   */
  words: { left: number; top: number; right: number; foot: number; lines: number; clear: number; low: number; under?: number; side?: number; note?: number };
  /** Between which two points of the scroll the work is done, the first buttons go and the last words come. */
  work: readonly [number, number];
  start: readonly [number, number];
  end: readonly [number, number];
}

export interface Room {
  /** Folder in public/media/ruimte. */
  folder: string;
  /** Screens of scrolling. */
  length: number;
  /** For screens that are wider than they are tall, and for phones. */
  wide: Shot;
  tall: Shot;
}
