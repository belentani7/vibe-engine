import { describe, expect, it } from 'vitest';
import { clamp, createRandom, damp, lerp, spiralPoint } from '../src/utils/math';

describe('clamp', () => {
  it('bounds values inside the range', () => {
    expect(clamp(-5, 0, 10)).toBe(0);
    expect(clamp(15, 0, 10)).toBe(10);
    expect(clamp(4, 0, 10)).toBe(4);
  });
});

describe('lerp', () => {
  it('interpolates linearly', () => {
    expect(lerp(0, 10, 0)).toBe(0);
    expect(lerp(0, 10, 0.5)).toBe(5);
    expect(lerp(0, 10, 1)).toBe(10);
  });
});

describe('damp', () => {
  it('moves toward the target without overshooting', () => {
    let value = 0;
    for (let i = 0; i < 120; i += 1) {
      value = damp(value, 1, 5, 1 / 60);
    }
    expect(value).toBeGreaterThan(0.95);
    expect(value).toBeLessThanOrEqual(1);
  });
});

describe('createRandom', () => {
  it('is reproducible for a given seed', () => {
    const a = createRandom(432);
    const b = createRandom(432);
    const first = [a(), a(), a()];
    const second = [b(), b(), b()];
    expect(first).toEqual(second);
  });

  it('stays within [0, 1)', () => {
    const random = createRandom(7);
    for (let i = 0; i < 500; i += 1) {
      const value = random();
      expect(value).toBeGreaterThanOrEqual(0);
      expect(value).toBeLessThan(1);
    }
  });

  it('produces a different stream for a different seed', () => {
    expect(createRandom(1)()).not.toBe(createRandom(2)());
  });
});

describe('spiralPoint', () => {
  const options = { armCount: 5, radius: 10, spin: 1.35, randomness: 0.3, thickness: 0.7 };

  it('is deterministic for the same seed', () => {
    const make = () => {
      const random = createRandom(99);
      return Array.from({ length: 50 }, (_, i) => spiralPoint(i, 50, options, random));
    };
    expect(make()).toEqual(make());
  });

  it('keeps particles finite and within the galaxy bounds', () => {
    const random = createRandom(5);
    for (let i = 0; i < 2000; i += 1) {
      const point = spiralPoint(i, 2000, options, random);
      expect(Number.isFinite(point.x)).toBe(true);
      expect(Number.isFinite(point.y)).toBe(true);
      expect(Number.isFinite(point.z)).toBe(true);
      expect(Math.hypot(point.x, point.z)).toBeLessThanOrEqual(options.radius * 2);
      expect(Math.abs(point.y)).toBeLessThanOrEqual(options.thickness);
    }
  });

  it('places the first particle near the galactic core', () => {
    const random = createRandom(3);
    const point = spiralPoint(0, 1000, options, random);
    expect(Math.hypot(point.x, point.z)).toBeLessThan(1);
  });
});
