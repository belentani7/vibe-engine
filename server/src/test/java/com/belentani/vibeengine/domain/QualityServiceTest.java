package com.belentani.vibeengine.domain;

import com.belentani.vibeengine.api.dto.GpuTier;
import com.belentani.vibeengine.api.dto.QualitySignalsRequest;
import com.belentani.vibeengine.api.dto.QualityTier;
import org.junit.jupiter.api.Test;

import static org.junit.jupiter.api.Assertions.assertEquals;
import static org.junit.jupiter.api.Assertions.assertFalse;
import static org.junit.jupiter.api.Assertions.assertTrue;

class QualityServiceTest {

    private final QualityService service = new QualityService();

    @Test
    void resolvesUltraForStrongDiscreteGpu() {
        var profile = service.evaluate(new QualitySignalsRequest(1.0, 16, false, 1600, true, GpuTier.DISCRETE));

        assertEquals(QualityTier.ULTRA, profile.tier());
        assertEquals(240_000, profile.particleCount());
        assertTrue(profile.bloom());
    }

    @Test
    void resolvesHighWhenCoreSignalsArePresent() {
        var profile = service.evaluate(new QualitySignalsRequest(2.0, 4, false, 1600, true, GpuTier.DISCRETE));

        assertEquals(QualityTier.HIGH, profile.tier());
        assertEquals(150_000, profile.particleCount());
    }

    @Test
    void capsIntegratedGpuAtMedium() {
        var profile = service.evaluate(new QualitySignalsRequest(1.0, 16, false, 1600, true, GpuTier.INTEGRATED));

        assertEquals(QualityTier.MEDIUM, profile.tier());
        assertFalse(profile.bloom());
        assertEquals(90_000, profile.particleCount());
    }

    @Test
    void forcesLowForSoftwareRasterizer() {
        var profile = service.evaluate(new QualitySignalsRequest(1.0, 32, false, 1920, true, GpuTier.SOFTWARE));

        assertEquals(QualityTier.LOW, profile.tier());
        assertTrue(profile.autoRotate());
        assertFalse(profile.bloom());
        assertEquals(45_000, profile.particleCount());
    }

    @Test
    void respectsReducedMotion() {
        var profile = service.evaluate(new QualitySignalsRequest(1.0, 16, true, 1600, true, GpuTier.DISCRETE));

        assertEquals(QualityTier.LOW, profile.tier());
        assertFalse(profile.autoRotate());
    }
}
