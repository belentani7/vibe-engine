package com.belentani.vibeengine.api.dto;

public record GalaxyConfig(
        int seed,
        int arms,
        double radius,
        double spin,
        double randomness,
        double thickness,
        int particleBudget,
        String algorithm) {
}
