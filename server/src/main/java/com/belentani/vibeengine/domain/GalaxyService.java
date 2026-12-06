package com.belentani.vibeengine.domain;

import com.belentani.vibeengine.api.dto.GalaxyConfig;
import com.belentani.vibeengine.api.dto.GalaxyPoint;
import com.belentani.vibeengine.api.dto.GalaxyPoints;
import com.belentani.vibeengine.api.dto.GalaxyRequest;
import org.springframework.stereotype.Service;

import java.util.ArrayList;
import java.util.List;

/**
 * Deterministic galaxy generator. The spiral and PRNG match
 * {@code src/utils/math.ts} and {@code src/scene/galaxy.ts}, so the same seed
 * reproduces the same visible structure across the browser and the API.
 */
@Service
public class GalaxyService {

    public static final String ALGORITHM = "mulberry32+spiral/1";
    public static final double DEFAULT_SPIN = 1.6;
    public static final double DEFAULT_RANDOMNESS = 0.14;
    public static final double DEFAULT_THICKNESS = 0.55;

    private static final double INNER_HUE = 0.53;
    private static final double OUTER_HUE = 0.79;
    private static final double GOLD_HUE = 0.09;
    private static final double TWO_PI = Math.PI * 2.0;

    public GalaxyConfig config(int seed, int arms, double radius, int particleBudget) {
        return new GalaxyConfig(
                seed,
                arms,
                radius,
                DEFAULT_SPIN,
                DEFAULT_RANDOMNESS,
                DEFAULT_THICKNESS,
                particleBudget,
                ALGORITHM);
    }

    public GalaxyPoints points(GalaxyRequest request) {
        int count = request.particleCount();
        int arms = request.arms();
        double radius = request.radius();
        double spin = request.spin();
        double randomness = request.randomness();
        double thickness = request.thickness();

        Mulberry32 random = new Mulberry32(request.seed());
        List<GalaxyPoint> points = new ArrayList<>(count);
        int perArm = Math.max(1, (int) Math.ceil((double) count / arms));

        for (int index = 0; index < count; index++) {
            int arm = index % arms;
            double step = perArm == 1
                    ? (double) index / Math.max(1, count - 1)
                    : (double) (index / arms) / (perArm - 1);
            double t = clamp(step, 0.0, 1.0);

            double angle = ((double) arm / arms) * TWO_PI + t * spin * TWO_PI;
            double r = Math.pow(t, 0.65) * radius;
            double spread = randomness * r;

            double x = Math.cos(angle) * r + (random.next() - 0.5) * spread;
            double y = (random.next() - 0.5) * thickness * (1.0 - t * 0.75);
            double z = Math.sin(angle) * r + (random.next() - 0.5) * spread;

            double radial = Math.min(1.0, Math.hypot(x, z) / radius);
            double hue = random.next() < 0.04 ? GOLD_HUE : INNER_HUE + (OUTER_HUE - INNER_HUE) * radial;
            double size = 0.25 + random.next() * 1.15;
            double phase = random.next() * TWO_PI;

            points.add(new GalaxyPoint(round(x), round(y), round(z), round(size), round(phase), round(hue)));
        }

        return new GalaxyPoints(request.seed(), points.size(), points);
    }

    private static double clamp(double value, double min, double max) {
        return Math.min(max, Math.max(min, value));
    }

    private static double round(double value) {
        return Math.round(value * 100_000.0) / 100_000.0;
    }
}
