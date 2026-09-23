package com.chessnova.backend.support;

import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import io.zonky.test.db.postgres.embedded.EmbeddedPostgres;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.boot.test.autoconfigure.web.servlet.AutoConfigureMockMvc;
import org.springframework.boot.test.context.SpringBootTest;
import org.springframework.boot.test.context.TestConfiguration;
import org.springframework.context.annotation.Bean;
import org.springframework.context.annotation.Import;
import org.springframework.context.annotation.Primary;
import org.springframework.http.MediaType;
import org.springframework.test.context.DynamicPropertyRegistry;
import org.springframework.test.context.DynamicPropertySource;
import org.springframework.test.web.servlet.MockMvc;
import org.springframework.test.web.servlet.MvcResult;
import org.springframework.test.web.servlet.request.MockHttpServletRequestBuilder;

import java.io.IOException;
import java.io.UncheckedIOException;
import java.time.Instant;
import java.util.UUID;

import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/**
 * Boots the whole backend against a real PostgreSQL (started in-process, no Docker needed) with the real
 * Flyway migrations. All integration tests share one database, so each test uses its own unique emails.
 */
@SpringBootTest
@AutoConfigureMockMvc
@Import(IntegrationTestBase.TestClockConfig.class)
public abstract class IntegrationTestBase {
    protected static final String ADMIN_EMAIL = "admin@test.local";
    protected static final String ADMIN_BOOTSTRAP_PASSWORD = "Bootstrap-Pass-1";
    protected static final String ADMIN_PASSWORD = "Admin-Password-2026";

    private static final EmbeddedPostgres POSTGRES;

    static {
        try {
            POSTGRES = EmbeddedPostgres.builder().start();
        } catch (IOException e) {
            throw new UncheckedIOException(e);
        }
    }

    @DynamicPropertySource
    static void properties(DynamicPropertyRegistry registry) {
        registry.add("spring.datasource.url", () -> POSTGRES.getJdbcUrl("postgres", "postgres"));
        registry.add("spring.datasource.username", () -> "postgres");
        registry.add("spring.datasource.password", () -> "postgres");
        registry.add("chessnova.jwt.secret", () -> "integration-test-secret-integration-test");
        registry.add("chessnova.bootstrap-admin.email", () -> ADMIN_EMAIL);
        registry.add("chessnova.bootstrap-admin.password", () -> ADMIN_BOOTSTRAP_PASSWORD);
    }

    @TestConfiguration
    static class TestClockConfig {
        @Bean
        @Primary
        MutableClock testClock() {
            return new MutableClock(Instant.parse("2026-10-01T09:00:00Z"));
        }
    }

    @Autowired protected MockMvc mvc;
    @Autowired protected ObjectMapper json;
    @Autowired protected MutableClock clock;

    private static String adminToken;

    /** Signs in as the bootstrap admin, changing the temporary password the first time. */
    protected String adminToken() throws Exception {
        if (adminToken == null) {
            JsonNode login = tryLogin(ADMIN_EMAIL, ADMIN_BOOTSTRAP_PASSWORD);
            if (login == null) {
                login = tryLogin(ADMIN_EMAIL, ADMIN_PASSWORD);
            } else {
                changePassword(login.get("token").asText(), ADMIN_BOOTSTRAP_PASSWORD, ADMIN_PASSWORD);
            }
            adminToken = login.get("token").asText();
        }
        return adminToken;
    }

    /** Creates a student through the admin API and signs them in with their own password. */
    protected TestStudent createStudent(String name, String batch) throws Exception {
        String email = name.toLowerCase().replace(' ', '.') + "." + UUID.randomUUID().toString().substring(0, 8) + "@test.local";
        JsonNode created = call(post("/api/v1/admin/students"), adminToken(),
                "{\"fullName\":\"" + name + "\",\"email\":\"" + email + "\",\"batch\":\"" + batch + "\"}", 201);
        String temporary = created.get("temporaryPassword").asText();
        String token = tryLogin(email, temporary).get("token").asText();
        String password = "Student-Pass-" + UUID.randomUUID().toString().substring(0, 6);
        changePassword(token, temporary, password);
        return new TestStudent(UUID.fromString(created.get("student").get("id").asText()), email, password, token);
    }

    protected JsonNode tryLogin(String email, String password) throws Exception {
        MvcResult result = mvc.perform(post("/api/v1/auth/login").contentType(MediaType.APPLICATION_JSON)
                .content("{\"email\":\"" + email + "\",\"password\":\"" + password + "\"}")).andReturn();
        return result.getResponse().getStatus() == 200 ? json.readTree(result.getResponse().getContentAsString()) : null;
    }

    protected void changePassword(String token, String current, String next) throws Exception {
        call(post("/api/v1/auth/change-password"), token,
                "{\"currentPassword\":\"" + current + "\",\"newPassword\":\"" + next + "\"}", 200);
    }

    /** Performs a request and checks the status; returns the JSON body (or null when empty). */
    protected JsonNode call(MockHttpServletRequestBuilder request, String token, String body, int expectedStatus)
            throws Exception {
        if (token != null) {
            request.header("Authorization", "Bearer " + token);
        }
        if (body != null) {
            request.contentType(MediaType.APPLICATION_JSON).content(body);
        }
        MvcResult result = mvc.perform(request).andReturn();
        int status = result.getResponse().getStatus();
        String content = result.getResponse().getContentAsString();
        if (status != expectedStatus) {
            throw new AssertionError("Expected " + expectedStatus + " but got " + status + ": " + content);
        }
        return content.isBlank() ? null : json.readTree(content);
    }

    protected JsonNode get(String url, String token, int expectedStatus) throws Exception {
        return call(org.springframework.test.web.servlet.request.MockMvcRequestBuilders.get(url), token, null, expectedStatus);
    }

    public record TestStudent(UUID id, String email, String password, String token) {
    }
}
