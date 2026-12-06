package com.belentani.vibeengine.api.dto;

import java.time.Instant;

public record HealthResponse(
        String status,
        String service,
        String version,
        String java,
        Instant timestamp) {
}
