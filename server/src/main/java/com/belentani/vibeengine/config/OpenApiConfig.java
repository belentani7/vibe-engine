package com.belentani.vibeengine.config;

import io.swagger.v3.oas.annotations.OpenAPIDefinition;
import io.swagger.v3.oas.annotations.info.Info;
import org.springframework.context.annotation.Configuration;

@Configuration
@OpenAPIDefinition(
        info = @Info(
                title = "Vibe Engine API",
                version = "1.0.0",
                description = "Deterministic WebGL galaxy configuration and adaptive GPU quality. "
                        + "Mirrors the TypeScript renderer so a scene can be reproduced from JSON."))
public class OpenApiConfig {
}
