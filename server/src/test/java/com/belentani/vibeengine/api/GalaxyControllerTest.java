package com.belentani.vibeengine.api;

import com.belentani.vibeengine.domain.GalaxyService;
import com.belentani.vibeengine.domain.QualityService;
import org.junit.jupiter.api.Test;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.WebMvcTest;
import org.springframework.context.annotation.Import;
import org.springframework.http.MediaType;
import org.springframework.test.web.servlet.MockMvc;

import static org.hamcrest.Matchers.hasSize;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.jsonPath;
import static org.springframework.test.web.servlet.result.MockMvcResultMatchers.status;

@WebMvcTest(GalaxyController.class)
@Import({GalaxyService.class, QualityService.class})
class GalaxyControllerTest {

    @Autowired
    private MockMvc mvc;

    @Test
    void healthReturnsOk() throws Exception {
        mvc.perform(get("/api/v1/health"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.status").value("ok"))
                .andExpect(jsonPath("$.service").value("vibe-engine-api"));
    }

    @Test
    void configReturnsDefaults() throws Exception {
        mvc.perform(get("/api/v1/galaxy/config"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.seed").value(432))
                .andExpect(jsonPath("$.arms").value(4))
                .andExpect(jsonPath("$.algorithm").value(GalaxyService.ALGORITHM));
    }

    @Test
    void pointsEndpointGeneratesRequestedCount() throws Exception {
        mvc.perform(post("/api/v1/galaxy/points")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"seed\":432,\"particleCount\":100,\"arms\":4}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.count").value(100))
                .andExpect(jsonPath("$.points", hasSize(100)));
    }

    @Test
    void qualityEndpointResolvesTier() throws Exception {
        mvc.perform(post("/api/v1/quality/evaluate")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"devicePixelRatio\":1.0,\"hardwareConcurrency\":16,"
                                + "\"reducedMotion\":false,\"viewportWidth\":1600,"
                                + "\"webgl2\":true,\"gpuTier\":\"discrete\"}"))
                .andExpect(status().isOk())
                .andExpect(jsonPath("$.tier").value("ultra"))
                .andExpect(jsonPath("$.particleCount").value(240000));
    }

    @Test
    void rejectsArmsOutsideRange() throws Exception {
        mvc.perform(post("/api/v1/galaxy/points")
                        .contentType(MediaType.APPLICATION_JSON)
                        .content("{\"arms\":99}"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("validation_error"));
    }

    @Test
    void rejectsInvalidQueryParameter() throws Exception {
        mvc.perform(get("/api/v1/galaxy/config").param("arms", "99"))
                .andExpect(status().isBadRequest())
                .andExpect(jsonPath("$.code").value("validation_error"));
    }
}
