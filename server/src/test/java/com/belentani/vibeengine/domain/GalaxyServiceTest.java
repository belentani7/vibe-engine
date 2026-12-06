package com.belentani.vibeengine.domain;

import com.belentani.vibeengine.api.dto.GalaxyPoints;
import com.belentani.vibeengine.api.dto.GalaxyRequest;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertTrue;

class GalaxyServiceTest {

    private final GalaxyService service = new GalaxyService();

    @Test
    void generationIsDeterministic() {
        GalaxyRequest request = new GalaxyRequest(432, 4, 10.0, 300, 0.14, 1.6, 0.55);

        GalaxyPoints first = service.points(request);
        GalaxyPoints second = service.points(request);

        assertEquals(first, second);
        assertEquals(300, first.count());
    }

    @Test
    void pointsStayWithinGalaxyBounds() {
        GalaxyRequest request = new GalaxyRequest(7, 5, 10.0, 2_000, 0.3, 1.6, 0.7);
        GalaxyPoints result = service.points(request);

        for (var point : result.points()) {
            assertTrue(Math.hypot(point.x(), point.z()) <= 20.0, "radial bound");
            assertTrue(Math.abs(point.y()) <= 0.7, "vertical bound");
            assertTrue(point.hue() >= 0.0 && point.hue() <= 1.0, "hue range");
        }
    }

    @Test
    void missingFieldsFallBackToDefaults() {
        GalaxyRequest request = new GalaxyRequest(null, null, null, null, null, null, null);

        assertEquals(432, request.seed());
        assertEquals(4, request.arms());
        assertEquals(5_000, request.particleCount());
        assertEquals(1.6, request.spin());
    }

    @Test
    void configExposesAlgorithmAndBudget() {
        var config = service.config(432, 4, 10.0, 50_000);

        assertEquals(432, config.seed());
        assertEquals(50_000, config.particleBudget());
        assertEquals(GalaxyService.ALGORITHM, config.algorithm());
    }
}
