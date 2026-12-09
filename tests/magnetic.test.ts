import { describe, expect, it } from 'vitest';
import { magnetOffset } from '@/lib/useMagnetic';

describe('magnetic stops', () => {
  it('pulls towards the pointer, never more than the cap', () => {
    for (let d = 1; d <= 60; d++) {
      const [x, y] = magnetOffset(d, 0);
      expect(x).toBeGreaterThanOrEqual(0);
      expect(x).toBeLessThanOrEqual(6);
      expect(y).toBe(0);
    }
    expect(magnetOffset(-20, 0)[0]).toBeLessThan(0);
  });
  it('has no pull at the centre or beyond the radius', () => {
    expect(magnetOffset(0, 0)).toEqual([0, 0]);
    expect(magnetOffset(61, 0)).toEqual([0, 0]);
    expect(Math.hypot(...magnetOffset(30, 30))).toBeLessThanOrEqual(6);
  });
});
