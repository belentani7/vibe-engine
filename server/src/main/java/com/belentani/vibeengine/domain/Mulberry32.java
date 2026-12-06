package com.belentani.vibeengine.domain;

/**
 * 32-bit deterministic PRNG that mirrors the mulberry32 implementation used by
 * the TypeScript renderer. The same seed yields the same sequence in both
 * runtimes, so a scene can be reproduced from a JSON payload alone.
 */
public final class Mulberry32 {

    private int state;

    public Mulberry32(int seed) {
        this.state = seed;
    }

    public double next() {
        state += 0x6D2B79F5;
        int t = state;
        t = (t ^ (t >>> 15)) * (t | 1);
        t = (t + (t ^ (t >>> 7)) * (61 | t)) ^ t;
        return ((t ^ (t >>> 14)) & 0xFFFFFFFFL) / 4_294_967_296.0;
    }
}
