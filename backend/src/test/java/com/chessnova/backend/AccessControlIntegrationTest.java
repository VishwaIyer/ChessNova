package com.chessnova.backend;

import com.chessnova.backend.support.IntegrationTestBase;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.test.web.servlet.MvcResult;

import java.time.Duration;
import java.time.Instant;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Who may see and do what. These are the problems found in the original code, now covered by tests. */
class AccessControlIntegrationTest extends IntegrationTestBase {

    @Test
    void newAccountsMustChangeTheirTemporaryPasswordFirst() throws Exception {
        String email = "first.login@test.local";
        JsonNode created = call(post("/api/v1/admin/students"), adminToken(),
                "{\"fullName\":\"First Login\",\"email\":\"" + email + "\",\"batch\":\"ROAD_TO_FIDE_RATED\"}", 201);
        String temporary = created.get("temporaryPassword").asText();
        assertThat(temporary).matches("[A-Za-z2-9]{4}-[A-Za-z2-9]{4}-[A-Za-z2-9]{4}");

        JsonNode login = tryLogin(email, temporary);
        assertThat(login.get("user").get("mustChangePassword").asBoolean()).isTrue();
        String token = login.get("token").asText();

        JsonNode blocked = get("/api/v1/me/dashboard", token, 403);
        assertThat(blocked.get("code").asText()).isEqualTo("PASSWORD_CHANGE_REQUIRED");
        get("/api/v1/auth/me", token, 200);

        call(post("/api/v1/auth/change-password"), token,
                "{\"currentPassword\":\"" + temporary + "\",\"newPassword\":\"short\"}", 400);
        changePassword(token, temporary, "A-much-better-password-1");
        JsonNode dashboard = get("/api/v1/me/dashboard", token, 200);
        assertThat(dashboard.get("profile").get("batchName").asText()).isEqualTo("Road to FIDE Rated Player");
    }

    @Test
    void thereIsNoPublicSignUp() throws Exception {
        call(post("/api/v1/auth/signup"), null, "{\"email\":\"x@test.local\",\"password\":\"secret123\",\"role\":[\"admin\"]}", 401);
        TestStudent student = createStudent("Signup Probe", "ROAD_TO_FIDE_RATED");
        call(post("/api/v1/auth/signup"), student.token(), "{}", 404);
    }

    @Test
    void studentsCannotUseAdminEndpoints() throws Exception {
        TestStudent student = createStudent("Curious Student", "ROAD_TO_TITLED");
        get("/api/v1/admin/students", student.token(), 403);
        call(post("/api/v1/admin/tournaments"), student.token(), "{}", 403);
    }

    @Test
    void responsesNeverContainPasswords() throws Exception {
        TestStudent student = createStudent("Private Person", "ROAD_TO_TITLED");
        String me = get("/api/v1/auth/me", student.token(), 200).toString();
        String list = get("/api/v1/admin/students", adminToken(), 200).toString();
        assertThat(me).doesNotContainIgnoringCase("password\":\"$2");
        assertThat(list).doesNotContain("$2a$");
        assertThat(me).doesNotContain("passwordHash");
    }

    @Test
    void errorsKeepTheirRealStatus() throws Exception {
        TestStudent student = createStudent("Error Checker", "ROAD_TO_FIDE_RATED");
        assertThat(get("/api/v1/tournaments/not-a-uuid", student.token(), 400).get("code").asText()).isEqualTo("BAD_REQUEST");
        get("/api/v1/nothing-here", student.token(), 404);
        get("/api/v1/me/dashboard", null, 401);
    }

    @Test
    void theFrontendMayCallTheApiFromTheBrowser() throws Exception {
        MvcResult result = mvc.perform(options("/api/v1/me/dashboard")
                .header("Origin", "http://localhost:5173")
                .header("Access-Control-Request-Method", "GET")
                .header("Access-Control-Request-Headers", "authorization")).andReturn();
        assertThat(result.getResponse().getStatus()).isEqualTo(200);
        assertThat(result.getResponse().getHeader("Access-Control-Allow-Origin")).isEqualTo("http://localhost:5173");

        MvcResult other = mvc.perform(options("/api/v1/me/dashboard")
                .header("Origin", "https://evil.example")
                .header("Access-Control-Request-Method", "GET")).andReturn();
        assertThat(other.getResponse().getHeader("Access-Control-Allow-Origin")).isNull();
    }

    @Test
    void studentsOnlySeeTheirOwnBatchesClassesAndChat() throws Exception {
        TestStudent fide = createStudent("Fide Student", "ROAD_TO_FIDE_RATED");
        TestStudent titled = createStudent("Titled Student", "ROAD_TO_TITLED");
        String start = Instant.parse("2026-10-02T17:00:00Z").toString();
        call(post("/api/v1/admin/classes"), adminToken(), "{\"batch\":\"ROAD_TO_TITLED\",\"title\":\"Titled only\","
                + "\"startsAt\":\"" + start + "\",\"durationMinutes\":60,\"meetingLink\":\"https://zoom.us/j/1\"}", 201);
        call(post("/api/v1/admin/classes"), adminToken(), "{\"batch\":\"ROAD_TO_FIDE_RATED\",\"title\":\"FIDE only\","
                + "\"startsAt\":\"" + start + "\",\"durationMinutes\":60,\"meetingLink\":\"https://zoom.us/j/2\"}", 201);

        String fideClasses = get("/api/v1/classes", fide.token(), 200).toString();
        assertThat(fideClasses).contains("FIDE only").doesNotContain("Titled only");

        call(post("/api/v1/chat/messages"), fide.token(), "{\"body\":\"Hello FIDE batch\"}", 200);
        assertThat(get("/api/v1/chat/messages", fide.token(), 200).toString()).contains("Hello FIDE batch");
        // A student cannot read the other batch, even by asking for it.
        assertThat(get("/api/v1/chat/messages?batch=ROAD_TO_FIDE_RATED", titled.token(), 200).toString())
                .doesNotContain("Hello FIDE batch");
        // Admins must say which batch they mean, and can then moderate.
        get("/api/v1/chat/messages", adminToken(), 400);
        JsonNode fideChat = get("/api/v1/chat/messages?batch=ROAD_TO_FIDE_RATED", adminToken(), 200);
        String messageId = fideChat.get(fideChat.size() - 1).get("id").asText();
        call(delete("/api/v1/admin/chat/messages/" + messageId), adminToken(), null, 204);
        assertThat(get("/api/v1/chat/messages", fide.token(), 200).toString()).doesNotContain("Hello FIDE batch");
    }

    @Test
    void repeatedWrongPasswordsAreThrottled() throws Exception {
        TestStudent student = createStudent("Forgetful Student", "ROAD_TO_FIDE_RATED");
        for (int i = 0; i < 8; i++) {
            call(post("/api/v1/auth/login"), null, "{\"email\":\"" + student.email() + "\",\"password\":\"wrong-" + i + "\"}", 401);
        }
        call(post("/api/v1/auth/login"), null,
                "{\"email\":\"" + student.email() + "\",\"password\":\"" + student.password() + "\"}", 429);
        clock.advance(Duration.ofMinutes(16));
        call(post("/api/v1/auth/login"), null,
                "{\"email\":\"" + student.email() + "\",\"password\":\"" + student.password() + "\"}", 200);
    }

    @Test
    void disabledAccountsAreLockedOutImmediately() throws Exception {
        TestStudent student = createStudent("Leaving Student", "ROAD_TO_TITLED");
        call(patch("/api/v1/admin/students/" + student.id()), adminToken(), "{\"active\":false}", 200);
        get("/api/v1/me/dashboard", student.token(), 401);
        JsonNode denied = call(post("/api/v1/auth/login"), null,
                "{\"email\":\"" + student.email() + "\",\"password\":\"" + student.password() + "\"}", 403);
        assertThat(denied.get("code").asText()).isEqualTo("ACCOUNT_DISABLED");
    }

    @Test
    void emailsAreUnique() throws Exception {
        TestStudent student = createStudent("Only Once", "ROAD_TO_TITLED");
        call(post("/api/v1/admin/students"), adminToken(),
                "{\"fullName\":\"Copy\",\"email\":\"" + student.email().toUpperCase() + "\",\"batch\":\"ROAD_TO_TITLED\"}", 409);
    }
}
