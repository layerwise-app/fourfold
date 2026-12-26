import { circle, ellipse, ink, leaf, line, print, smooth, wedge, around } from '../draw';
import type { PrintFamily } from '../types';

export const lemons: PrintFamily = {
  id: 'lemons',
  name: 'Lemons',
  from: '2026-01-01',
  colors: ['#fbf2d8', '#f1bf22', '#3f8052', '#23465a'],
  front: [
    print(
      'lemon', 0, 'none',
      ink(2, leaf(58, 20, 98, 6, 22, -3)),
      ink(1, smooth([8, 84], [14, 58], [34, 32], [60, 24], [80, 34], [86, 56], [72, 78], [44, 90], [22, 88])),
      ink(3, line(58, 26, 66, 8, 4.4)),
      ink(0, leaf(34, 70, 62, 38, 9, -5))
    ),
    print(
      'lemon slice', 3, 'all',
      ink(1, circle(50, 50, 45)),
      ink(0, circle(50, 50, 38)),
      ink(1, around(8, 50, 50, 6, 35, 21, -67.5))
    ),
    print(
      'lemon leaves', 0, 'none',
      ink(2, leaf(44, 96, 10, 14, 34, 4), leaf(46, 94, 92, 34, 34, 5)),
      ink(0, line(43, 88, 17, 30, 2.8), line(50, 88, 84, 42, 2.8))
    ),
    print(
      'blossom', 1, 'sides',
      ink(0, around(5, 50, 52, 4, 46, 32)),
      ink(3, circle(50, 52, 10))
    )
  ],
  back: [
    print('half lemon', 2, 'sides', ink(0, wedge(50, 34, 38, 0, 180)), ink(1, wedge(50, 38, 30, 0, 56), wedge(50, 38, 30, 62, 118), wedge(50, 38, 30, 124, 180))),
    print('pip', 2, 'all', ink(0, leaf(50, 22, 50, 78, 30))),
    print('dots', 2, 'all', ink(1, ellipse(25, 25, 10), ellipse(75, 25, 10), ellipse(25, 75, 10), ellipse(75, 75, 10)))
  ]
};
