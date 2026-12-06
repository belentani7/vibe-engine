package com.belentani.vibeengine.api.dto;

import com.fasterxml.jackson.annotation.JsonValue;

public enum QualityTier {
    ULTRA,
    HIGH,
    MEDIUM,
    LOW;

    @JsonValue
    public String value() {
        return name().toLowerCase(java.util.Locale.ROOT);
    }
}
