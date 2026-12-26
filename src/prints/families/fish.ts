import { circle, ink, leaf, line, poly, print, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const fish: PrintFamily = {
  id: 'fish',
  name: 'Harbor Fish',
  from: '2026-01-01',
  colors: ['#dde7df', '#1f7078', '#dc4b2c', '#16324a'],
  front: [
    print(
      'herring', 0, 'ends',
      ink(3, leaf(2, 50, 82, 50, 46), poly([70, 50], [99, 24], [92, 50], [99, 76])),
      ink(0, circle(17, 50, 4), wedge(26, 50, 22, -60, 60, 18), line(44, 44, 68, 47, 3.4), line(44, 56, 68, 53, 3.4))
    ),
    print(
      'flounder', 1, 'ends',
      ink(2, leaf(4, 50, 84, 50, 76), poly([74, 50], [98, 30], [98, 70])),
      ink(3, circle(22, 50, 6)),
      ink(0, circle(44, 36, 5), circle(59, 50, 5), circle(44, 64, 5))
    ),
    print(
      'swell', 0, 'sides',
      ink(1, wedge(50, 34, 50, 0, 180, 36), wedge(50, 34, 24, 0, 180), wedge(50, 86, 50, 0, 180, 36), wedge(50, 86, 24, 0, 180)),
      ink(1, wedge(0, 8, 26, 0, 90), wedge(100, 8, 26, 90, 180))
    ),
    print(
      'net float', 2, 'all',
      ink(0, circle(50, 50, 36)),
      ink(3, circle(50, 50, 24)),
      ink(2, circle(50, 50, 9))
    )
  ],
  back: [
    print('minnow', 3, 'ends', ink(0, leaf(14, 50, 72, 50, 26), poly([62, 50], [86, 34], [86, 66])), ink(3, circle(27, 50, 3.4))),
    print('scales', 3, 'sides', ink(1, wedge(50, 50, 46, 0, 180, 35), wedge(50, 50, 24, 0, 180, 13), wedge(50, 0, 46, 0, 180, 35), wedge(50, 0, 24, 0, 180, 13))),
    print('bubble', 3, 'all', ink(2, circle(50, 50, 20)), ink(3, circle(50, 50, 10)))
  ]
};
