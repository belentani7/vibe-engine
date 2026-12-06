package com.belentani.vibeengine.api.dto;

import com.fasterxml.jackson.annotation.JsonCreator;
import com.fasterxml.jackson.annotation.JsonValue;

public enum GpuTier {
    SOFTWARE,
    INTEGRATED,
    DISCRETE,
    UNKNOWN;

    @JsonValue
    public String value() {
        return name().toLowerCase(java.util.Locale.ROOT);
    }

    @JsonCreator
    public static GpuTier from(String raw) {
        if (raw == null || raw.isBlank()) {
            return UNKNOWN;
        }
        return valueOf(raw.trim().toUpperCase(java.util.Locale.ROOT));
    }
}
