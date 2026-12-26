import { circle, ink, line, poly, print, rect, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const roofs: PrintFamily = {
  id: 'roofs',
  name: 'Rooftops',
  from: '2026-01-01',
  colors: ['#f2e4cc', '#c6553c', '#5b8d8c', '#26363e'],
  front: [
    print(
      'gable house', 2, 'none',
      ink(0, rect(14, 46, 72, 54)),
      ink(1, poly([50, 6], [98, 50], [2, 50])),
      ink(3, rect(22, 62, 20, 38), rect(56, 60, 20, 18), rect(70, 8, 11, 26))
    ),
    print(
      'tower', 0, 'sides',
      ink(3, rect(28, 34, 44, 66)),
      ink(1, poly([50, 0], [80, 36], [20, 36])),
      ink(0, wedge(50, 56, 9, 180, 360), rect(41, 56, 18, 10), rect(41, 78, 18, 22))
    ),
    print(
      'row houses', 0, 'none',
      ink(2, rect(0, 30, 36, 70)),
      ink(1, rect(36, 12, 32, 88)),
      ink(3, rect(68, 42, 32, 58)),
      ink(0, rect(10, 44, 14, 16), rect(10, 72, 14, 16), rect(45, 26, 14, 16), rect(45, 56, 14, 16), rect(77, 56, 14, 16))
    ),
    print(
      'dome', 1, 'sides',
      ink(3, rect(12, 60, 76, 40)),
      ink(0, wedge(50, 60, 34, 180, 360), line(50, 28, 50, 6, 5), rect(24, 74, 12, 26), rect(44, 74, 12, 26), rect(64, 74, 12, 26))
    )
  ],
  back: [
    print('window', 3, 'all', ink(0, rect(24, 24, 52, 52)), ink(3, line(50, 24, 50, 76, 5), line(24, 50, 76, 50, 5))),
    print('roof tiles', 3, 'sides', ink(1, wedge(25, 2, 23, 0, 180), wedge(75, 2, 23, 0, 180), wedge(50, 36, 23, 0, 180), wedge(0, 36, 23, 0, 90), wedge(100, 36, 23, 90, 180), wedge(25, 70, 23, 0, 180), wedge(75, 70, 23, 0, 180))),
    print('stairs', 3, 'none', ink(2, poly([0, 100], [0, 80], [20, 80], [20, 60], [40, 60], [40, 40], [60, 40], [60, 20], [80, 20], [80, 0], [100, 0], [100, 100])), ink(3, circle(74, 70, 8)))
  ]
};
