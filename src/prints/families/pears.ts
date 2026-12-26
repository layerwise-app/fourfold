import { ellipse, ink, leaf, line, mirrored, print, smooth, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const pears: PrintFamily = {
  id: 'pears',
  name: 'Pears',
  from: '2026-01-01',
  colors: ['#edeed6', '#a4a944', '#da713f', '#37482a'],
  front: [
    print(
      'pear', 0, 'none',
      ink(1, smooth([48, 16], [62, 24], [66, 44], [82, 64], [76, 88], [50, 96], [24, 88], [18, 66], [32, 46], [36, 26])),
      ink(3, line(50, 20, 58, 2, 4.6, 50, 10), leaf(56, 10, 94, 16, 17, -3)),
      ink(0, leaf(30, 82, 40, 48, 9, 4))
    ),
    print(
      'cut pear', 2, 'sides',
      ink(0, mirrored([50, 8], [36, 16], [30, 40], [14, 64], [22, 88], [50, 95])),
      ink(1, mirrored([50, 46], [38, 58], [36, 72], [50, 82])),
      ink(3, leaf(44, 56, 42, 74, 8), leaf(56, 56, 58, 74, 8), line(50, 0, 50, 12, 5))
    ),
    print(
      'orchard leaf', 3, 'none',
      ink(1, leaf(16, 94, 84, 8, 44, -6)),
      ink(3, line(18, 92, 76, 20, 3.6, 40, 44))
    ),
    print(
      'pear blossom', 0, 'sides',
      ink(2, ellipse(50, 24, 20), ellipse(24, 44, 20), ellipse(76, 44, 20), ellipse(34, 74, 20), ellipse(66, 74, 20)),
      ink(3, ellipse(50, 51, 14)),
      ink(0, ellipse(50, 51, 6))
    )
  ],
  back: [
    print('stem and leaf', 1, 'none', ink(3, line(50, 98, 50, 10, 5, 42, 50), leaf(47, 52, 88, 26, 22, -4))),
    print('core', 1, 'all', ink(0, wedge(50, 50, 32, 0, 360)), ink(3, leaf(40, 32, 40, 68, 12), leaf(60, 32, 60, 68, 12))),
    print('basket weave', 1, 'turn', ink(3, line(10, 14, 44, 14, 7), line(10, 28, 44, 28, 7), line(10, 42, 44, 42, 7), line(56, 58, 90, 58, 7), line(56, 72, 90, 72, 7), line(56, 86, 90, 86, 7), line(58, 10, 58, 44, 7), line(72, 10, 72, 44, 7), line(86, 10, 86, 44, 7), line(14, 56, 14, 90, 7), line(28, 56, 28, 90, 7), line(42, 56, 42, 90, 7)))
  ]
};
