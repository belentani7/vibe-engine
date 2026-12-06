package com.belentani.vibeengine.domain;

import com.belentani.vibeengine.api.dto.GpuTier;
import com.belentani.vibeengine.api.dto.QualityProfile;
import com.belentani.vibeengine.api.dto.QualitySignalsRequest;
import com.belentani.vibeengine.api.dto.QualityTier;
import org.springframework.stereotype.Service;

/**
 * Server-side mirror of the browser quality resolver
 * ({@code src/app/quality.ts}). Keeping both implementations in sync means a
 * backend can recommend a budget before the first frame is rendered.
 */
@Service
public class QualityService {

    public QualityProfile evaluate(QualitySignalsRequest signals) {
        int score = 0;

        int cores = signals.hardwareConcurrency();
        if (cores >= 8) {
            score += 2;
        } else if (cores >= 4) {
            score += 1;
        }

        if (signals.devicePixelRatio() <= 1.5) {
            score += 1;
        }
        if (signals.webgl2()) {
            score += 1;
        }
        if (signals.viewportWidth() >= 1200) {
            score += 1;
        }

        if (signals.reducedMotion()) {
            score = Math.min(score, 1);
        }
        if (signals.gpuTier() == GpuTier.INTEGRATED) {
            score = Math.min(score, 2);
        }
        if (signals.gpuTier() == GpuTier.SOFTWARE) {
            score = Math.min(score, 0);
        }

        QualityTier tier = score >= 4 ? QualityTier.ULTRA
                : score >= 3 ? QualityTier.HIGH
                : score >= 2 ? QualityTier.MEDIUM
                : QualityTier.LOW;

        boolean autoRotate = !signals.reducedMotion();

        return switch (tier) {
            case ULTRA -> new QualityProfile(tier, 240_000, 12_000, 2.0, true, true, autoRotate);
            case HIGH -> new QualityProfile(tier, 150_000, 8_000, 1.75, true, true, autoRotate);
            case MEDIUM -> new QualityProfile(tier, 90_000, 5_000, 1.5, false, true, autoRotate);
            case LOW -> new QualityProfile(tier, 45_000, 2_500, 1.25, false, false, autoRotate);
        };
    }
}
