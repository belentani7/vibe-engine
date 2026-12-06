export type QualityTier = 'ultra' | 'high' | 'medium' | 'low';
export type GpuTier = 'software' | 'integrated' | 'discrete' | 'unknown';

export interface QualitySignals {
  devicePixelRatio: number;
  hardwareConcurrency: number;
  reducedMotion: boolean;
  viewportWidth: number;
  webgl2: boolean;
  gpuTier: GpuTier;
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
  const {
    devicePixelRatio,
    hardwareConcurrency,
    reducedMotion,
    viewportWidth,
    webgl2,
    gpuTier,
  } = signals;

  let score = 0;
  if (hardwareConcurrency >= 8) score += 2;
  else if (hardwareConcurrency >= 4) score += 1;

  if (devicePixelRatio <= 1.5) score += 1;
  if (webgl2) score += 1;
  if (viewportWidth >= 1200) score += 1;

  if (reducedMotion) score = Math.min(score, 1);
  if (gpuTier === 'integrated') score = Math.min(score, 2);
  if (gpuTier === 'software') score = Math.min(score, 0);

  const tier: QualityTier =
    score >= 4 ? 'ultra' : score >= 3 ? 'high' : score >= 2 ? 'medium' : 'low';

  return {
    tier,
    ...PROFILES[tier],
    autoRotate: !reducedMotion,
  };
};

/**
 * Best-effort read of the unmasked GPU name. The extension is optional and
 * some browsers hide it, so every failure path degrades to `unknown`.
 */
export const detectGpuTier = (): GpuTier => {
  try {
    const canvas = document.createElement('canvas');
    const gl = canvas.getContext('webgl2');
    if (!gl) return 'unknown';

    const extension = gl.getExtension('WEBGL_debug_renderer_info');
    const renderer = extension
      ? String(gl.getParameter(extension.UNMASKED_RENDERER_WEBGL))
      : '';
    const name = renderer.toLowerCase();

    if (/swiftshader|llvmpipe|software|basic render|microsoft basic/.test(name)) {
      return 'software';
    }
    if (/nvidia|geforce|quadro|rtx|gtx|radeon rx|arc a\d/.test(name)) {
      return 'discrete';
    }
    if (/intel|uhd|iris|radeon graphics|vega \d+ graphics|mali|adreno/.test(name)) {
      return 'integrated';
    }
    return 'unknown';
  } catch {
    return 'unknown';
  }
};
