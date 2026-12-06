export const clamp = (value: number, min: number, max: number): number =>
  Math.min(max, Math.max(min, value));

export const lerp = (a: number, b: number, t: number): number => a + (b - a) * t;

/**
 * Frame-rate independent exponential smoothing.
 * `lambda` is the convergence rate per second.
 */
export const damp = (current: number, target: number, lambda: number, delta: number): number =>
  lerp(current, target, 1 - Math.exp(-lambda * delta));

/**
 * Deterministic 32-bit PRNG (mulberry32). Same seed always yields the same
 * sequence on every platform, which keeps generated scenes reproducible.
 */
export const createRandom = (seed: number): (() => number) => {
  let state = seed >>> 0;
  return () => {
    state = (state + 0x6d2b79f5) | 0;
    let t = Math.imul(state ^ (state >>> 15), 1 | state);
    t = (t + Math.imul(t ^ (t >>> 7), 61 | t)) ^ t;
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296;
  };
};

export interface Vec3 {
  x: number;
  y: number;
  z: number;
}

export interface SpiralOptions {
  armCount: number;
  radius: number;
  spin: number;
  randomness: number;
  thickness: number;
}

/**
 * Position of the `index`-th particle in a logarithmic spiral galaxy.
 * Deterministic for a given index/count/options/random source.
 */
export const spiralPoint = (
  index: number,
  count: number,
  options: SpiralOptions,
  random: () => number,
): Vec3 => {
  const { armCount, radius, spin, randomness, thickness } = options;
  const safeArms = Math.max(1, Math.floor(armCount));
  const perArm = Math.max(1, Math.ceil(count / safeArms));
  const arm = index % safeArms;
  const step =
    perArm === 1
      ? index / Math.max(1, count - 1)
      : Math.floor(index / safeArms) / (perArm - 1);
  const t = clamp(step, 0, 1);

  const angle = (arm / safeArms) * Math.PI * 2 + t * spin * Math.PI * 2;
  const r = Math.pow(t, 0.65) * radius;
  const spread = randomness * r;

  return {
    x: Math.cos(angle) * r + (random() - 0.5) * spread,
    y: (random() - 0.5) * thickness * (1 - t * 0.75),
    z: Math.sin(angle) * r + (random() - 0.5) * spread,
  };
};
