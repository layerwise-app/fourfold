import { around, circle, ink, line, poly, print, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const suns: PrintFamily = {
  id: 'suns',
  name: 'Suns',
  from: '2026-01-01',
  colors: ['#fae8cd', '#e2542f', '#f0a823', '#592536'],
  front: [
    print(
      'sun', 0, 'all',
      ink(1, around(16, 50, 50, 26, 50, 11, 11.25)),
      ink(2, circle(50, 50, 28)),
      ink(3, circle(50, 50, 13))
    ),
    print(
      'sunrise', 3, 'sides',
      ink(1, wedge(50, 100, 78, 180, 360)),
      ink(2, wedge(50, 100, 58, 180, 360)),
      ink(0, wedge(50, 100, 38, 180, 360)),
      ink(3, wedge(50, 100, 18, 180, 360))
    ),
    print(
      'sunbeams', 2, 'none',
      ink(3, wedge(0, 100, 150, -90, -76), wedge(0, 100, 150, -62, -48), wedge(0, 100, 150, -34, -20), wedge(0, 100, 150, -7, 0)),
      ink(1, wedge(0, 100, 46, -90, 0)),
      ink(0, wedge(0, 100, 26, -90, 0))
    ),
    print(
      'eclipse', 0, 'ends',
      ink(3, circle(50, 50, 44)),
      ink(2, circle(62, 50, 32)),
      ink(1, circle(70, 50, 20))
    )
  ],
  back: [
    print('ray', 1, 'sides', ink(0, poly([50, 8], [68, 92], [32, 92]))),
    print('rings', 1, 'all', ink(3, circle(50, 50, 34)), ink(1, circle(50, 50, 22)), ink(3, circle(50, 50, 10))),
    print('horizon', 1, 'none', ink(2, wedge(30, 60, 22, 180, 360)), ink(3, line(0, 64, 100, 64, 8), line(0, 82, 100, 82, 8)))
  ]
};
