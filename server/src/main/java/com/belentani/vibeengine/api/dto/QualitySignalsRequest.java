package com.belentani.vibeengine.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record QualitySignalsRequest(
        @DecimalMin("0.5") @DecimalMax("8.0") Double devicePixelRatio,
        @Min(1) @Max(256) Integer hardwareConcurrency,
        Boolean reducedMotion,
        @Min(320) @Max(16000) Integer viewportWidth,
        Boolean webgl2,
        GpuTier gpuTier) {

    public QualitySignalsRequest {
        devicePixelRatio = devicePixelRatio == null ? 1.0 : devicePixelRatio;
        hardwareConcurrency = hardwareConcurrency == null ? 8 : hardwareConcurrency;
        reducedMotion = reducedMotion != null && reducedMotion;
        viewportWidth = viewportWidth == null ? 1440 : viewportWidth;
        webgl2 = webgl2 == null || webgl2;
        gpuTier = gpuTier == null ? GpuTier.UNKNOWN : gpuTier;
    }
}
