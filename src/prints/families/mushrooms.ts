import { circle, ellipse, ink, leaf, line, mirrored, print, smooth, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const mushrooms: PrintFamily = {
  id: 'mushrooms',
  name: 'Mushrooms',
  from: '2026-01-01',
  colors: ['#efe2cb', '#b44a2f', '#c99a62', '#3b2c28'],
  front: [
    print(
      'toadstool', 0, 'sides',
      ink(2, mirrored([50, 94], [36, 92], [40, 66], [42, 46], [50, 44])),
      ink(1, wedge(50, 54, 44, 180, 360)),
      ink(0, circle(50, 28, 8), circle(27, 41, 6), circle(73, 41, 6))
    ),
    print(
      'gills', 3, 'sides',
      ink(2, wedge(50, 78, 46, 180, 360)),
      ink(3, line(50, 78, 16, 58, 3), line(50, 78, 30, 38, 3), line(50, 78, 50, 30, 3), line(50, 78, 70, 38, 3), line(50, 78, 84, 58, 3)),
      ink(0, ellipse(50, 80, 13, 9))
    ),
    print(
      'tall mushrooms', 2, 'none',
      ink(0, line(34, 100, 34, 36, 9, 40, 70), line(70, 100, 70, 62, 9)),
      ink(3, mirrored([50, 6], [37, 14], [28, 40], [50, 44]).replace(/([\d.]+) ([\d.]+)/g, (_, x, y) => `${Number(x) - 16} ${y}`)),
      ink(1, wedge(72, 66, 22, 180, 360))
    ),
    print(
      'moss', 0, 'none',
      ink(3, line(20, 100, 24, 40, 4, 14, 70), line(50, 100, 50, 24, 4, 56, 60), line(80, 100, 74, 50, 4, 86, 76)),
      ink(1, circle(25, 34, 13), circle(75, 44, 13)),
      ink(2, circle(50, 18, 15))
    )
  ],
  back: [
    print('spores', 1, 'none', ink(0, circle(30, 28, 11), circle(68, 44, 8), circle(38, 72, 7), circle(78, 80, 11))),
    print('cap', 1, 'sides', ink(0, wedge(50, 66, 36, 180, 360)), ink(3, wedge(50, 66, 36, 0, 26, 0), wedge(50, 66, 36, 154, 180))),
    print('grass', 1, 'none', ink(3, leaf(20, 100, 36, 20, 13, 4), leaf(50, 100, 54, 34, 13, -3), leaf(78, 100, 70, 14, 13, -4)), ink(3, smooth([0, 100], [50, 90], [100, 100], [50, 104])))
  ]
};
