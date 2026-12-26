import { circle, ink, line, poly, print, rect, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const boats: PrintFamily = {
  id: 'boats',
  name: 'Little Boats',
  from: '2026-01-01',
  colors: ['#f2ebdc', '#c63a2b', '#e2ab33', '#27507c'],
  front: [
    print(
      'sailboat', 0, 'none',
      ink(3, poly([8, 72], [94, 72], [78, 94], [22, 94])),
      ink(1, poly([48, 6], [48, 66], [8, 66])),
      ink(2, poly([54, 18], [54, 66], [88, 66]))
    ),
    print(
      'steamer', 2, 'none',
      ink(3, poly([4, 58], [96, 58], [82, 90], [16, 90]), rect(58, 14, 16, 30)),
      ink(0, rect(26, 40, 54, 18)),
      ink(1, rect(58, 20, 16, 9), circle(38, 49, 4.4), circle(53, 49, 4.4), circle(68, 49, 4.4))
    ),
    print(
      'pennant', 0, 'none',
      ink(3, line(16, 4, 16, 96, 7)),
      ink(1, poly([20, 8], [94, 31], [20, 54])),
      ink(0, circle(40, 31, 8))
    ),
    print(
      'life ring', 3, 'all',
      ink(0, circle(50, 50, 40)),
      ink(1, wedge(50, 50, 40, -22, 22), wedge(50, 50, 40, 68, 112), wedge(50, 50, 40, 158, 202), wedge(50, 50, 40, 248, 292)),
      ink(3, circle(50, 50, 19))
    )
  ],
  back: [
    print('waves', 3, 'sides', ink(0, line(4, 22, 50, 22, 8, 27, 48), line(50, 22, 96, 22, 8, 73, 48), line(4, 46, 50, 46, 8, 27, 72), line(50, 46, 96, 46, 8, 73, 72), line(4, 70, 50, 70, 8, 27, 96), line(50, 70, 96, 70, 8, 73, 96))),
    print('paper boat', 1, 'sides', ink(0, poly([10, 52], [90, 52], [70, 80], [30, 80]), poly([50, 18], [70, 52], [30, 52])), ink(1, line(50, 22, 50, 52, 3))),
    print('signal flag', 0, 'none', ink(1, poly([0, 0], [100, 0], [0, 100])), ink(0, circle(50, 50, 13)), ink(1, wedge(50, 50, 13, -45, 135)))
  ]
};
