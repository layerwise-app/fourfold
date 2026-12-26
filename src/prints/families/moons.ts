import { around, circle, ink, print, wedge, smooth } from '../draw';
import type { PrintFamily } from '../types';

export const moons: PrintFamily = {
  id: 'moons',
  name: 'Moons',
  from: '2026-01-01',
  colors: ['#e9e1c9', '#1c2b46', '#dba53f', '#7f9db3'],
  front: [
    print('full moon', 1, 'none', ink(0, circle(50, 50, 42)), ink(3, circle(36, 38, 9), circle(62, 58, 13), circle(40, 70, 6))),
    print('crescent', 0, 'ends', ink(1, circle(52, 50, 44)), ink(0, circle(70, 50, 36))),
    print('half moon', 3, 'ends', ink(1, wedge(50, 50, 42, 90, 270)), ink(0, wedge(50, 50, 42, -90, 90))),
    print('star', 1, 'all', ink(2, around(4, 50, 50, -10, 46, 17), around(4, 50, 50, -8, 28, 11, -45)))
  ],
  back: [
    print('night cloud', 2, 'none', ink(0, smooth([6, 68], [10, 52], [24, 50], [28, 28], [48, 20], [62, 36], [68, 52], [88, 54], [94, 68], [70, 73], [30, 73]))),
    print('small moon', 2, 'ends', ink(1, circle(48, 50, 24)), ink(2, circle(60, 50, 20))),
    print('spark', 2, 'all', ink(1, around(4, 50, 50, -6, 26, 11)))
  ]
};
