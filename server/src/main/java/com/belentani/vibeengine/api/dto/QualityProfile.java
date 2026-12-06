package com.belentani.vibeengine.api.dto;

public record QualityProfile(
        QualityTier tier,
        int particleCount,
        int starCount,
        double maxPixelRatio,
        boolean bloom,
        boolean antialias,
        boolean autoRotate) {
}
