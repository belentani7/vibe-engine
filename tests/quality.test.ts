import { describe, expect, it } from 'vitest';
import { computeQuality } from '../src/app/quality';

const base = {
  devicePixelRatio: 1,
  hardwareConcurrency: 16,
  reducedMotion: false,
  viewportWidth: 1600,
  webgl2: true,
  gpuTier: 'discrete' as const,
};

describe('computeQuality', () => {
  it('resolves ultra for a strong, full-width device', () => {
    const profile = computeQuality(base);
    expect(profile.tier).toBe('ultra');
    expect(profile.bloom).toBe(true);
    expect(profile.particleCount).toBe(240_000);
    expect(profile.autoRotate).toBe(true);
  });

  it('resolves high when only core and WebGL signals are strong', () => {
    const profile = computeQuality({
      ...base,
      devicePixelRatio: 2,
      hardwareConcurrency: 4,
    });
    expect(profile.tier).toBe('high');
    expect(profile.bloom).toBe(true);
    expect(profile.maxPixelRatio).toBe(1.75);
  });

  it('resolves medium for a modest device', () => {
    const profile = computeQuality({
      ...base,
      devicePixelRatio: 2,
      hardwareConcurrency: 8,
      viewportWidth: 800,
      webgl2: false,
    });
    expect(profile.tier).toBe('medium');
    expect(profile.bloom).toBe(false);
    expect(profile.particleCount).toBe(90_000);
  });

  it('resolves low and disables auto-rotation for reduced motion', () => {
    const profile = computeQuality({ ...base, reducedMotion: true });
    expect(profile.tier).toBe('low');
    expect(profile.autoRotate).toBe(false);
    expect(profile.particleCount).toBe(45_000);
  });

  it('never exceeds the device pixel ratio cap', () => {
    const profile = computeQuality({ ...base, devicePixelRatio: 4 });
    expect(profile.maxPixelRatio).toBeLessThanOrEqual(2);
  });

  it('caps integrated GPUs at medium regardless of CPU signals', () => {
    const profile = computeQuality({ ...base, gpuTier: 'integrated' });
    expect(profile.tier).toBe('medium');
    expect(profile.bloom).toBe(false);
  });

  it('forces low for software rasterizers', () => {
    const profile = computeQuality({ ...base, gpuTier: 'software' });
    expect(profile.tier).toBe('low');
    expect(profile.bloom).toBe(false);
  });

  it('is deterministic for identical signals', () => {
    expect(computeQuality(base)).toEqual(computeQuality(base));
  });
});
