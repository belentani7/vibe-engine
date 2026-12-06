package com.belentani.vibeengine.api.dto;

import jakarta.validation.constraints.DecimalMax;
import jakarta.validation.constraints.DecimalMin;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;

public record GalaxyRequest(
        @Min(0) Integer seed,
        @Min(1) @Max(12) Integer arms,
        @Min(1) @Max(60) Double radius,
        @Min(1) @Max(20000) Integer particleCount,
        @DecimalMin("0.0") @DecimalMax("1.0") Double randomness,
        @DecimalMin("0.0") @DecimalMax("5.0") Double spin,
        @DecimalMin("0.0") @DecimalMax("5.0") Double thickness) {

    public static final int DEFAULT_SEED = 432;

    public GalaxyRequest {
        seed = seed == null ? DEFAULT_SEED : seed;
        arms = arms == null ? 4 : arms;
        radius = radius == null ? 10.0 : radius;
        particleCount = particleCount == null ? 5000 : particleCount;
        randomness = randomness == null ? 0.14 : randomness;
        spin = spin == null ? 1.6 : spin;
        thickness = thickness == null ? 0.55 : thickness;
    }
}
