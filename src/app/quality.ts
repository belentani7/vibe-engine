export type QualityTier = 'ultra' | 'high' | 'medium' | 'low';

export interface QualitySignals {
  devicePixelRatio: number;
  hardwareConcurrency: number;
  reducedMotion: boolean;
  viewportWidth: number;
  webgl2: boolean;
}

export interface QualityProfile {
  tier: QualityTier;
  particleCount: number;
  starCount: number;
  maxPixelRatio: number;
  bloom: boolean;
  antialias: boolean;
  autoRotate: boolean;
}

const PROFILES: Record<
  QualityTier,
  Pick<QualityProfile, 'particleCount' | 'starCount' | 'maxPixelRatio' | 'bloom' | 'antialias'>
> = {
  ultra: {
    particleCount: 240_000,
    starCount: 12_000,
    maxPixelRatio: 2,
    bloom: true,
    antialias: true,
  },
  high: {
    particleCount: 150_000,
    starCount: 8_000,
    maxPixelRatio: 1.75,
    bloom: true,
    antialias: true,
  },
  medium: {
    particleCount: 90_000,
    starCount: 5_000,
    maxPixelRatio: 1.5,
    bloom: false,
    antialias: true,
  },
  low: {
    particleCount: 45_000,
    starCount: 2_500,
    maxPixelRatio: 1.25,
    bloom: false,
    antialias: false,
  },
};

/**
 * Picks a rendering budget from cheap, synchronous signals. Deliberately
 * deterministic so the same device and preferences always resolve to the
 * same profile, and so it can be unit tested without a browser.
 */
export const computeQuality = (signals: QualitySignals): QualityProfile => {
  const { devicePixelRatio, hardwareConcurrency, reducedMotion, viewportWidth, webgl2 } = signals;

  let score = 0;
  if (hardwareConcurrency >= 8) score += 2;
  else if (hardwareConcurrency >= 4) score += 1;

  if (devicePixelRatio <= 1.5) score += 1;
  if (webgl2) score += 1;
  if (viewportWidth >= 1200) score += 1;

  if (reducedMotion) score = Math.min(score, 1);

  const tier: QualityTier =
    score >= 4 ? 'ultra' : score >= 3 ? 'high' : score >= 2 ? 'medium' : 'low';

  return {
    tier,
    ...PROFILES[tier],
    autoRotate: !reducedMotion,
  };
};
