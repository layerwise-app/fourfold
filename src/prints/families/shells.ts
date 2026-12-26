import { around, circle, ink, leaf, line, print, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const shells: PrintFamily = {
  id: 'shells',
  name: 'Seashells',
  from: '2026-01-01',
  colors: ['#f4eadb', '#e2835f', '#2f8086', '#712c3b'],
  front: [
    print(
      'scallop', 0, 'sides',
      ink(1, wedge(50, 88, 82, 215, 325)),
      ink(3, line(50, 88, 24, 22, 3.4), line(50, 88, 41, 12, 3.4), line(50, 88, 59, 12, 3.4), line(50, 88, 76, 22, 3.4), wedge(50, 90, 16, 180, 360))
    ),
    print(
      'spiral', 2, 'none',
      ink(0, wedge(52, 50, 42, 0, 180), wedge(44, 50, 34, 180, 360)),
      ink(2, wedge(46, 50, 25, 0, 180), wedge(50, 50, 21, 180, 360)),
      ink(0, wedge(51, 50, 13, 0, 180), wedge(48, 50, 10, 180, 360))
    ),
    print(
      'starfish', 3, 'sides',
      ink(1, around(5, 50, 53, -14, 48, 25)),
      ink(0, circle(50, 53, 4), circle(50, 30, 3), circle(29, 46, 3), circle(71, 46, 3), circle(37, 71, 3), circle(63, 71, 3))
    ),
    print(
      'razor clam', 0, 'none',
      ink(2, leaf(12, 78, 88, 22, 34, -4)),
      ink(0, line(22, 70, 80, 27, 3, 46, 40), line(28, 74, 84, 32, 3, 58, 58)),
      ink(3, circle(22, 24, 8), circle(80, 78, 8))
    )
  ],
  back: [
    print('ripple', 2, 'sides', ink(0, wedge(50, 100, 50, 180, 360, 40), wedge(50, 100, 28, 180, 360, 18), wedge(50, 40, 50, 200, 340, 40))),
    print('pebbles', 2, 'none', ink(0, leaf(12, 32, 58, 20, 24), circle(76, 48, 11), leaf(28, 82, 72, 78, 20)), ink(3, circle(32, 56, 7))),
    print('coral', 2, 'none', ink(1, line(46, 100, 50, 14, 8, 40, 60), line(45, 70, 18, 30, 8, 18, 60), line(46, 56, 82, 24, 8, 80, 54)))
  ]
};
