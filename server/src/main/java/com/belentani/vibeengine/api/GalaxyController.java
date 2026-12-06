package com.belentani.vibeengine.api;

import com.belentani.vibeengine.api.dto.GalaxyConfig;
import com.belentani.vibeengine.api.dto.GalaxyPoints;
import com.belentani.vibeengine.api.dto.GalaxyRequest;
import com.belentani.vibeengine.api.dto.HealthResponse;
import com.belentani.vibeengine.api.dto.QualityProfile;
import com.belentani.vibeengine.api.dto.QualitySignalsRequest;
import com.belentani.vibeengine.domain.GalaxyService;
import com.belentani.vibeengine.domain.QualityService;
import io.swagger.v3.oas.annotations.Operation;
import io.swagger.v3.oas.annotations.tags.Tag;
import jakarta.validation.Valid;
import jakarta.validation.constraints.Max;
import jakarta.validation.constraints.Min;
import org.springframework.validation.annotation.Validated;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.PostMapping;
import org.springframework.web.bind.annotation.RequestBody;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RequestParam;
import org.springframework.web.bind.annotation.RestController;

import java.time.Instant;

@RestController
@RequestMapping("/api/v1")
@Validated
@Tag(name = "Galaxy", description = "Deterministic galaxy generation and adaptive quality")
public class GalaxyController {

    private final GalaxyService galaxyService;
    private final QualityService qualityService;

    public GalaxyController(GalaxyService galaxyService, QualityService qualityService) {
        this.galaxyService = galaxyService;
        this.qualityService = qualityService;
    }

    @GetMapping("/health")
    @Operation(summary = "Liveness probe with runtime metadata")
    public HealthResponse health() {
        return new HealthResponse(
                "ok",
                "vibe-engine-api",
                "1.0.0",
                System.getProperty("java.version"),
                Instant.now());
    }

    @GetMapping("/galaxy/config")
    @Operation(summary = "Return the default generation parameters for a seed")
    public GalaxyConfig config(
            @RequestParam(defaultValue = "432") @Min(0) int seed,
            @RequestParam(defaultValue = "4") @Min(1) @Max(12) int arms,
            @RequestParam(defaultValue = "10") @Min(1) @Max(60) double radius,
            @RequestParam(defaultValue = "50000") @Min(1) @Max(240000) int particleBudget) {
        return galaxyService.config(seed, arms, radius, particleBudget);
    }

    @PostMapping("/galaxy/points")
    @Operation(summary = "Generate deterministic spiral points (max 20,000 per request)")
    public GalaxyPoints points(@Valid @RequestBody GalaxyRequest request) {
        return galaxyService.points(request);
    }

    @PostMapping("/quality/evaluate")
    @Operation(summary = "Resolve a rendering budget from browser and GPU signals")
    public QualityProfile evaluate(@Valid @RequestBody QualitySignalsRequest signals) {
        return qualityService.evaluate(signals);
    }
}
