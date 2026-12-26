import { circle, ink, line, poly, print, rect } from '../draw';
import type { PrintFamily } from '../types';

export const checks: PrintFamily = {
  id: 'checks',
  name: 'Kitchen Checks',
  from: '2026-01-01',
  colors: ['#efe6d5', '#a83c28', '#e39547', '#35241f'],
  front: [
    print(
      'gingham', 0, 'none',
      ink(2, rect(50, 0, 50, 100), rect(0, 50, 100, 50)),
      ink(1, rect(50, 50, 50, 50))
    ),
    print(
      'diamond', 1, 'all',
      ink(0, poly([50, 6], [94, 50], [50, 94], [6, 50])),
      ink(3, poly([50, 34], [66, 50], [50, 66], [34, 50]))
    ),
    print(
      'windowpane', 0, 'all',
      ink(3, rect(12, 12, 76, 76)),
      ink(0, rect(20, 20, 60, 60)),
      ink(1, rect(36, 36, 28, 28))
    ),
    print(
      'hourglass', 3, 'all',
      ink(2, poly([8, 8], [92, 8], [50, 50]), poly([8, 92], [92, 92], [50, 50]))
    )
  ],
  back: [
    print('pinstripe', 1, 'all', ink(0, line(20, 0, 20, 100, 5), line(50, 0, 50, 100, 5), line(80, 0, 80, 100, 5))),
    print('corner', 1, 'none', ink(2, poly([0, 0], [100, 0], [0, 100])), ink(0, poly([0, 0], [46, 0], [0, 46]))),
    print('button', 1, 'all', ink(0, circle(50, 50, 22)), ink(1, circle(42, 42, 4), circle(58, 42, 4), circle(42, 58, 4), circle(58, 58, 4)))
  ]
};
