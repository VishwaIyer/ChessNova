package com.chessnova.backend.config;

import org.springframework.boot.context.properties.ConfigurationProperties;

import java.util.List;

/** Settings under {@code chessnova.*} in application.yml, mostly supplied through environment variables. */
@ConfigurationProperties(prefix = "chessnova")
public record AppProperties(Jwt jwt, Cors cors, BootstrapAdmin bootstrapAdmin, Lichess lichess) {

    public record Jwt(String secret, long expirationMinutes) {
    }

    public record Cors(List<String> allowedOrigins) {
    }

    public record BootstrapAdmin(String email, String password, String fullName) {
    }

    public record Lichess(String baseUrl) {
    }
}
