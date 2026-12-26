import { describe, expect, it } from 'vitest';
import { hold, nearness, profile, sample } from '~/cloth/bend';

const under = (grab: number, finger: number, size: number) => {
  const at = sample(profile(hold(grab, finger, size), size), grab);
  return size / 2 + (at.x - size / 2) * nearness(at.z);
};

describe('the held cloth', () => {
  it('stays exactly under the finger', () => {
    for (const size of [2, 3, 5, 6])
      for (const grab of [1.6, 2.5, 3.4, 4.7, size].filter((g) => g <= size))
        for (let finger = grab; finger > Math.max(1.4 - grab, -2.5); finger -= 0.05)
          expect(Math.abs(under(grab, finger, size) - finger), `${size} ${grab} ${finger}`).toBeLessThan(0.06);
  });

  it('never jumps', () => {
    for (const grab of [2.5, 4, 5.5, 6]) {
      let last = hold(grab, grab, 6);
      for (let finger = grab; finger > 1.6 - grab; finger -= 0.01) {
        const next = hold(grab, finger, 6);
        expect(Math.abs(next.hinge - last.hinge)).toBeLessThan(0.06);
        expect(Math.abs(next.r - last.r)).toBeLessThan(0.04);
        last = next;
      }
    }
  });

  it('reaches every line and folds at the nearest one', () => {
    for (let line = 1; line < 6; line++) {
      const grab = Math.min(6, line + 1.5);
      const h = hold(grab, 2 * line - grab, 6);
      expect(h.line).toBe(line);
      expect(h.ready).toBe(true);
      expect(Math.abs(h.hinge - line)).toBeLessThan(0.12);
    }
    expect(hold(6, 5.8, 6).ready).toBe(false);
  });
});
