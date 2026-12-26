import { circle, ellipse, ink, leaf, line, poly, print, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const cups: PrintFamily = {
  id: 'cups',
  name: 'Coffee Cups',
  from: '2026-01-01',
  colors: ['#e6ebe6', '#15505f', '#df6a2a', '#9db6a9'],
  front: [
    print(
      'coffee cup', 0, 'none',
      ink(1, wedge(78, 48, 18, -90, 90, 9), wedge(44, 30, 38, 0, 180), poly([10, 82], [78, 82], [70, 92], [18, 92])),
      ink(2, wedge(44, 30, 27, 30, 150, 20)),
      ink(3, line(34, 24, 34, 4, 4.5, 26, 14), line(54, 24, 54, 4, 4.5, 46, 14))
    ),
    print(
      'coffee pot', 2, 'none',
      ink(1, poly([34, 26], [66, 26], [80, 92], [20, 92]), poly([32, 40], [8, 30], [26, 60]), circle(50, 14, 7)),
      ink(1, wedge(74, 50, 19, -80, 80, 11)),
      ink(0, leaf(50, 40, 50, 78, 19))
    ),
    print(
      'cup from above', 1, 'ends',
      ink(3, circle(46, 50, 42), line(82, 50, 100, 50, 12)),
      ink(0, circle(46, 50, 32)),
      ink(2, circle(46, 50, 23))
    ),
    print(
      'coffee bean', 0, 'turn',
      ink(2, ellipse(50, 50, 42, 29, -45)),
      ink(0, line(22, 78, 50, 50, 5, 44, 76), line(50, 50, 78, 22, 5, 56, 24))
    )
  ],
  back: [
    print('spoon', 3, 'sides', ink(1, line(50, 40, 50, 94, 6), ellipse(50, 26, 13, 19))),
    print('steam', 3, 'none', ink(0, line(28, 92, 28, 50, 7, 14, 70), line(28, 50, 28, 8, 7, 42, 30), line(64, 92, 64, 50, 7, 50, 70), line(64, 50, 64, 8, 7, 78, 30))),
    print('sugar cube', 3, 'all', ink(0, poly([26, 26], [74, 26], [74, 74], [26, 74])), ink(1, circle(50, 50, 7)))
  ]
};
