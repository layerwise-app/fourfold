import { circle, ink, leaf, line, poly, print, smooth, wedge } from '../draw';
import type { PrintFamily } from '../types';

export const birds: PrintFamily = {
  id: 'birds',
  name: 'Garden Birds',
  from: '2026-01-01',
  colors: ['#f3e2d0', '#e0704f', '#dfa93d', '#1d4a4c'],
  front: [
    print(
      'songbird', 0, 'none',
      ink(3, smooth([10, 34], [20, 20], [36, 20], [46, 36], [66, 46], [84, 62], [70, 80], [44, 84], [22, 70], [16, 50])),
      ink(3, poly([74, 60], [99, 46], [97, 74], [74, 74]), line(44, 82, 42, 98, 3.4), line(56, 82, 58, 98, 3.4)),
      ink(2, poly([13, 28], [0, 36], [13, 40])),
      ink(1, leaf(34, 50, 78, 70, 24, 4)),
      ink(0, circle(26, 31, 4))
    ),
    print(
      'nest', 2, 'sides',
      ink(3, wedge(50, 44, 44, 0, 180)),
      ink(0, leaf(24, 48, 40, 18, 20), leaf(76, 48, 60, 18, 20), leaf(50, 48, 50, 10, 22)),
      ink(3, wedge(50, 44, 44, 4, 176)),
      ink(1, wedge(50, 44, 34, 16, 164, 29), wedge(50, 44, 20, 20, 160, 15))
    ),
    print(
      'swallow', 1, 'sides',
      ink(3, leaf(50, 10, 50, 66, 22), leaf(48, 26, 4, 52, 20, -8), leaf(52, 26, 96, 52, 20, 8), poly([44, 54], [28, 96], [50, 72], [72, 96], [56, 54])),
      ink(0, leaf(50, 34, 50, 62, 10))
    ),
    print(
      'twig', 0, 'none',
      ink(3, line(4, 88, 92, 18, 5, 40, 40)),
      ink(1, leaf(34, 56, 12, 20, 19), leaf(34, 58, 74, 76, 19), leaf(60, 36, 50, 4, 17), leaf(62, 36, 98, 48, 17))
    )
  ],
  back: [
    print('feather', 3, 'none', ink(0, leaf(22, 86, 80, 14, 32, 4)), ink(3, line(16, 94, 74, 22, 3, 52, 60), line(44, 60, 34, 52, 3), line(56, 46, 46, 36, 3), line(48, 58, 66, 56, 3))),
    print('banded egg', 3, 'sides', ink(2, smooth([50, 16], [70, 34], [76, 58], [66, 78], [50, 84], [34, 78], [24, 58], [30, 34])), ink(3, line(27, 58, 73, 58, 7), line(31, 70, 69, 70, 4))),
    print('footprints', 3, 'none', ink(1, line(30, 46, 30, 14, 5), line(30, 46, 12, 22, 5), line(30, 46, 48, 22, 5), line(70, 90, 70, 58, 5), line(70, 90, 52, 66, 5), line(70, 90, 88, 66, 5)))
  ]
};
