import { circle, ink, leaf, line, print, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const wheat: PrintFamily = {
  id: 'wheat',
  name: 'Harvest',
  from: '2026-01-01',
  colors: ['#f3e7ca', '#cb8c1f', '#a4b39a', '#5c3a1c'],
  front: [
    print(
      'wheat ear', 0, 'sides',
      ink(3, line(50, 100, 50, 20, 4)),
      ink(1, leaf(50, 28, 50, 0, 15), leaf(48, 44, 22, 18, 15), leaf(52, 44, 78, 18, 15), leaf(48, 62, 18, 38, 15), leaf(52, 62, 82, 38, 15), leaf(48, 80, 16, 58, 15), leaf(52, 80, 84, 58, 15))
    ),
    print(
      'sheaf', 1, 'none',
      ink(3, leaf(50, 60, 14, 4, 15, 4), leaf(50, 60, 38, 0, 15, 2), leaf(50, 60, 64, 0, 15, -2), leaf(50, 60, 88, 8, 15, -4), leaf(50, 52, 22, 100, 15), leaf(50, 52, 50, 100, 15), leaf(50, 52, 78, 100, 15)),
      ink(0, line(32, 60, 68, 54, 9))
    ),
    print(
      'furrows', 2, 'none',
      ink(3, line(0, 92, 100, 62, 7, 50, 62), line(0, 72, 100, 42, 7, 50, 42), line(0, 52, 100, 22, 7, 50, 22), line(0, 32, 100, 2, 7, 50, 2))
    ),
    print(
      'low sun', 0, 'sides',
      ink(1, wedge(50, 70, 32, 180, 360)),
      ink(3, line(0, 76, 100, 76, 6), line(16, 90, 84, 90, 6)),
      ink(2, line(50, 30, 50, 8, 6), line(24, 40, 10, 22, 6), line(76, 40, 90, 22, 6))
    )
  ],
  back: [
    print('grain', 3, 'turn', ink(1, leaf(26, 78, 74, 22, 28)), ink(3, line(32, 71, 68, 29, 3.4))),
    print('three grains', 3, 'sides', ink(0, leaf(50, 12, 50, 50, 18), leaf(28, 48, 28, 88, 18), leaf(72, 48, 72, 88, 18))),
    print('stubble', 3, 'sides', ink(2, line(20, 100, 20, 58, 6), line(40, 100, 40, 36, 6), line(60, 100, 60, 36, 6), line(80, 100, 80, 58, 6)), ink(1, circle(50, 16, 8)))
  ]
};
