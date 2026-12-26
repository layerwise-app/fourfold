import { circle, ink, leaf, line, print } from '../draw';
import type { PrintFamily } from '../types';

export const leaves: PrintFamily = {
  id: 'leaves',
  name: 'Leaves',
  from: '2026-01-01',
  colors: ['#efe6cf', '#7a8135', '#d39a2a', '#22382f'],
  front: [
    print(
      'broad leaf', 0, 'none',
      ink(1, leaf(14, 92, 88, 6, 52, 8)),
      ink(0, line(16, 90, 82, 14, 3.4, 58, 62), line(42, 62, 38, 34, 3), line(58, 46, 58, 20, 3), line(38, 66, 68, 66, 3), line(56, 48, 82, 44, 3))
    ),
    print(
      'fern', 3, 'sides',
      ink(2, line(50, 100, 50, 8, 4), leaf(50, 88, 10, 62, 17), leaf(50, 88, 90, 62, 17), leaf(50, 64, 14, 38, 16), leaf(50, 64, 86, 38, 16), leaf(50, 42, 22, 18, 14), leaf(50, 42, 78, 18, 14), leaf(50, 32, 50, 2, 14))
    ),
    print(
      'berry sprig', 0, 'none',
      ink(3, line(22, 98, 74, 12, 4, 30, 44), line(34, 58, 14, 40, 3.4), line(46, 40, 78, 46, 3.4), line(30, 74, 62, 78, 3.4)),
      ink(2, circle(76, 13, 12), circle(14, 36, 12), circle(82, 48, 12), circle(66, 80, 12))
    ),
    print(
      'paired leaves', 2, 'sides',
      ink(3, leaf(50, 98, 8, 8, 34, 4), leaf(50, 98, 92, 8, 34, -4)),
      ink(0, line(49, 92, 18, 24, 2.6), line(51, 92, 82, 24, 2.6))
    )
  ],
  back: [
    print('small leaf', 1, 'none', ink(0, leaf(24, 80, 78, 20, 34, 5)), ink(1, line(26, 78, 70, 28, 3, 50, 58))),
    print('seed dots', 1, 'all', ink(3, circle(50, 50, 15)), ink(0, circle(50, 50, 6))),
    print('stripes', 1, 'all', ink(3, line(28, 0, 28, 100, 12), line(72, 0, 72, 100, 12)))
  ]
};
