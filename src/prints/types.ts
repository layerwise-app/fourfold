import type { SymmetryName } from '~/game/rules';

/** 0 is the bare cloth, 1 to 3 are the inks. */
export type Ink = 0 | 1 | 2 | 3;

/**
 * A flat shape in a cell of 100 by 100. `d` is an SVG path that uses only
 * absolute M, L, C, Q, and Z, which the helpers in `draw.ts` return.
 */
export type Shape = { ink: Ink; d: string };

export type Print = {
  /** Read aloud by screen readers, so say what it looks like: "lemon slice". */
  name: string;
  /** The color that fills the cell behind the shapes. */
  ground: Ink;
  /** Which mirrored versions look the same. A test checks this. */
  symmetry: SymmetryName;
  shapes: Shape[];
};

export type PrintFamily = {
  id: string;
  name: string;
  /**
   * The first day this family may appear. Give a new family a day after the
   * last published one, so days that people have played never change.
   */
  from: string;
  /** Cloth and 3 inks. The darkest needs 4.5:1 contrast on the table. */
  colors: readonly [string, string, string, string];
  /** 3 or 4 prints for the front and 2 or 3 for the back. */
  front: Print[];
  back: Print[];
};
