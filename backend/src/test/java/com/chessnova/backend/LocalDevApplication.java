package com.chessnova.backend;

import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.springframework.boot.SpringApplication;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;

/**
 * Runs the backend on this computer with its own PostgreSQL (no installation or Docker needed):
 *
 * <pre>./mvnw spring-boot:test-run</pre>
 *
 * Data is kept in backend/.local-db between runs (delete the folder to start fresh). The first admin is
 * admin@chessnova.local with the temporary password "ChangeMe-Admin-1", which must be changed on first
 * sign-in. Lives in test sources so none of this ends up in the production build.
 */
public class LocalDevApplication {
    public static void main(String[] args) throws IOException {
        Path dataDir = Path.of(System.getProperty("user.dir"), ".local-db");
        Files.createDirectories(dataDir);
        EmbeddedPostgres postgres = EmbeddedPostgres.builder()
                .setDataDirectory(dataDir)
                .setCleanDataDirectory(false)
                .setPort(54329)
                .start();
        Runtime.getRuntime().addShutdownHook(new Thread(() -> {
            try {
                postgres.close();
            } catch (IOException ignored) {
                // shutting down anyway
            }
        }));

        setIfAbsent("spring.datasource.url", postgres.getJdbcUrl("postgres", "postgres"));
        setIfAbsent("spring.datasource.username", "postgres");
        setIfAbsent("spring.datasource.password", "postgres");
        // A fixed key only for local development, so sign-ins survive restarts. Never used in production.
        setIfAbsent("chessnova.jwt.secret", "local-development-only-secret-not-for-production");
        setIfAbsent("chessnova.bootstrap-admin.email", "admin@chessnova.local");
        setIfAbsent("chessnova.bootstrap-admin.password", "ChangeMe-Admin-1");
        SpringApplication.run(BackendApplication.class, args);
    }

    private static void setIfAbsent(String key, String value) {
        if (System.getProperty(key) == null) {
            System.setProperty(key, value);
        }
    }
}
