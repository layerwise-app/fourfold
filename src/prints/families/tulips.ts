import { ink, leaf, line, mirrored, print, smooth, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const tulips: PrintFamily = {
  id: 'tulips',
  name: 'Tulips',
  from: '2026-01-01',
  colors: ['#f5e7df', '#b8243b', '#e79a94', '#2b5742'],
  front: [
    print(
      'tulip', 0, 'sides',
      ink(3, line(50, 100, 50, 50, 5), leaf(50, 98, 12, 58, 20, 5), leaf(50, 98, 88, 58, 20, -5)),
      ink(1, mirrored([50, 62], [28, 54], [18, 32], [20, 6], [36, 20], [50, 2]))
    ),
    print(
      'open tulip', 2, 'sides',
      ink(1, leaf(50, 92, 8, 16, 38), leaf(50, 92, 92, 16, 38), leaf(50, 94, 50, 4, 40)),
      ink(0, leaf(50, 88, 50, 44, 12))
    ),
    print(
      'tulip leaf', 0, 'none',
      ink(3, leaf(22, 98, 78, 4, 38, -12), leaf(26, 98, 94, 56, 22, 5))
    ),
    print(
      'bulb', 3, 'none',
      ink(2, smooth([50, 14], [56, 34], [80, 54], [78, 78], [50, 90], [22, 78], [20, 54], [44, 34])),
      ink(3, line(50, 86, 46, 40, 3.4, 34, 64), line(50, 86, 56, 40, 3.4, 68, 64)),
      ink(0, leaf(50, 32, 64, 2, 13, 3))
    )
  ],
  back: [
    print('petal', 1, 'sides', ink(2, leaf(50, 12, 50, 88, 44)), ink(1, leaf(50, 40, 50, 84, 14))),
    print('petal row', 1, 'sides', ink(0, wedge(25, 0, 25, 0, 180), wedge(75, 0, 25, 0, 180)), ink(2, wedge(25, 50, 25, 0, 180), wedge(75, 50, 25, 0, 180))),
    print('bud', 1, 'none', ink(0, line(40, 100, 52, 48, 5, 34, 70), leaf(42, 84, 78, 58, 15, 3)), ink(2, leaf(50, 60, 62, 10, 34)))
  ]
};
