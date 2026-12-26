import { circle, ellipse, ink, leaf, line, print, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const beetles: PrintFamily = {
  id: 'beetles',
  name: 'Beetles',
  from: '2026-01-01',
  colors: ['#e7e4c6', '#1f6250', '#b5bb58', '#1a2422'],
  front: [
    print(
      'beetle', 0, 'sides',
      ink(3, line(32, 44, 6, 28, 4, 14, 44), line(68, 44, 94, 28, 4, 86, 44), line(30, 60, 4, 62, 4), line(70, 60, 96, 62, 4), line(34, 76, 10, 94, 4, 14, 80), line(66, 76, 90, 94, 4, 86, 80), line(44, 18, 30, 4, 3.4), line(56, 18, 70, 4, 3.4), wedge(50, 32, 19, 180, 360)),
      ink(1, ellipse(50, 62, 28, 32)),
      ink(2, circle(39, 54, 6), circle(61, 54, 6), circle(42, 74, 5), circle(58, 74, 5)),
      ink(0, line(50, 32, 50, 94, 3))
    ),
    print(
      'open wings', 1, 'sides',
      ink(2, leaf(48, 34, 6, 86, 34, 6), leaf(52, 34, 94, 86, 34, -6)),
      ink(3, ellipse(50, 54, 11, 34), circle(50, 18, 11)),
      ink(0, circle(50, 46, 3.6), circle(50, 60, 3.6), circle(50, 74, 3.6))
    ),
    print(
      'ladybug', 2, 'none',
      ink(3, wedge(26, 70, 16, 180, 360), line(20, 58, 10, 42, 4), line(34, 70, 34, 82, 4), line(54, 70, 54, 82, 4), line(74, 70, 74, 82, 4)),
      ink(1, wedge(56, 70, 38, 180, 360)),
      ink(0, circle(46, 54, 5.4), circle(64, 48, 5.4), circle(76, 60, 5.4))
    ),
    print(
      'nibbled leaf', 0, 'none',
      ink(1, leaf(12, 90, 88, 10, 48)),
      ink(0, circle(30, 38, 13), circle(76, 58, 12), line(14, 88, 80, 18, 3.4))
    )
  ],
  back: [
    print('grub', 3, 'none', ink(2, wedge(52, 54, 32, 90, 330, 15)), ink(3, circle(74, 34, 3))),
    print('wing case', 3, 'all', ink(1, ellipse(50, 50, 24, 32)), ink(3, line(50, 14, 50, 86, 4))),
    print('trail', 3, 'turn', ink(0, circle(20, 80, 6), circle(38, 62, 6), circle(62, 38, 6), circle(80, 20, 6)))
  ]
};
