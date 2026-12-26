import * as prints from '~/prints';
import type { PrintFamily } from '~/prints/types';

/** Everything you are likely to change lives here. */
export const config = {
  name: 'Fourfold',
  description:
    'A daily puzzle about folding a printed cloth. 1 cloth, 1 picture, and about 3 good minutes.',

  /** The address search engines should index, such as "https://fourfold.app". */
  url: '',

  /** The table and the text on it. The cloth brings all other color. */
  colors: {
    table: '#d9ddd6',
    light: '#eff1eb',
    shade: '#c3c9c1',
    ink: '#23291f',
    quiet: '#4b5347',
    line: '#a7aea2'
  },

  /** Self-hosted, both under the SIL Open Font License. */
  fonts: {
    serif: "'Bona Nova', 'Iowan Old Style', Georgia, serif",
    sans: "'Hanken Grotesk Variable', 'Helvetica Neue', Arial, sans-serif"
  },

  /** Print families, from 1 line each in `src/prints/index.ts`. */
  families: Object.values(prints) as PrintFamily[],

  /** The first cloth on the clothesline. */
  firstDay: '2026-01-01',

  /** Fewest folds for each weekday. */
  folds: {
    monday: 2,
    tuesday: 3,
    wednesday: 3,
    thursday: 4,
    friday: 4,
    saturday: 5,
    sunday: 5
  },

  practice: { from: 2, to: 6 },

  /** Hints for each day: the first shows the line, the second folds it. */
  hints: 2,

  /** Missed days that don't break a streak, for each Monday to Sunday. */
  freeDaysPerWeek: 1,

  /** Finished players needed before the chart of folds appears. */
  chartFrom: 20,

  /** Parts of the game that can be switched off. */
  parts: {
    lesson: true,
    hints: true,
    practice: true,
    sound: true,
    everyone: true,
    offline: true
  }
};

export const foldsByWeekday = [
  config.folds.monday,
  config.folds.tuesday,
  config.folds.wednesday,
  config.folds.thursday,
  config.folds.friday,
  config.folds.saturday,
  config.folds.sunday
];
