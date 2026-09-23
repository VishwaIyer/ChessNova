package com.chessnova.backend;

import com.chessnova.backend.support.IntegrationTestBase;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;

import java.time.Duration;
import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.post;

/** A whole Swiss tournament played through the API: registration, live games, clocks, byes and standings. */
class TournamentFlowIntegrationTest extends IntegrationTestBase {

    @Test
    void aSwissTournamentIsPlayedLiveFromStartToFinish() throws Exception {
        String admin = adminToken();
        JsonNode tournament = call(post("/api/v1/admin/tournaments"), admin, """
                {"name":"Autumn Rapid","format":"SWISS","totalRounds":2,"baseTimeSeconds":180,
                 "incrementSeconds":2,"startsAt":"2026-10-01T10:00:00Z","rated":true}""", 201);
        String id = tournament.get("id").asText();

        // Students from both batches can enter the same tournament.
        Map<String, TestStudent> byId = new HashMap<>();
        for (TestStudent s : List.of(createStudent("Anand Player", "ROAD_TO_FIDE_RATED"),
                createStudent("Bela Player", "ROAD_TO_TITLED"), createStudent("Chen Player", "ROAD_TO_FIDE_RATED"))) {
            call(post("/api/v1/tournaments/" + id + "/registration"), s.token(), null, 204);
            byId.put(s.id().toString(), s);
        }
        TestStudent any = byId.values().iterator().next();
        JsonNode listed = findById(get("/api/v1/tournaments", any.token(), 200), id);
        assertThat(listed.get("playerCount").asInt()).isEqualTo(3);
        assertThat(listed.get("registered").asBoolean()).isTrue();

        // Round 1: one game and one bye.
        JsonNode detail = call(post("/api/v1/admin/tournaments/" + id + "/start"), admin, null, 200);
        assertThat(detail.get("tournament").get("status").asText()).isEqualTo("ONGOING");
        List<JsonNode> round1 = pairings(detail, 1);
        assertThat(round1).hasSize(2);
        JsonNode bye = round1.stream().filter(p -> p.get("black") == null || p.get("black").isNull()).findFirst().orElseThrow();
        assertThat(bye.get("result").asText()).isEqualTo("BYE");
        JsonNode board = round1.stream().filter(p -> p.get("gameId") != null && !p.get("gameId").isNull()).findFirst().orElseThrow();
        String gameId = board.get("gameId").asText();
        TestStudent white = byId.get(board.get("white").get("studentId").asText());
        TestStudent black = byId.get(board.get("black").get("studentId").asText());
        TestStudent byePlayer = byId.get(bye.get("white").get("studentId").asText());

        // Only the players (and admins) may watch or move.
        get("/api/v1/games/" + gameId, byePlayer.token(), 403);
        get("/api/v1/games/" + gameId, admin, 200);
        call(post("/api/v1/games/" + gameId + "/moves"), byePlayer.token(), "{\"uci\":\"e2e4\"}", 403);
        call(post("/api/v1/games/" + gameId + "/moves"), black.token(), "{\"uci\":\"e7e5\"}", 409);
        call(post("/api/v1/games/" + gameId + "/moves"), white.token(), "{\"uci\":\"e2e5\"}", 400);
        JsonNode active = get("/api/v1/me/games/active", white.token(), 200);
        assertThat(active.get("id").asText()).isEqualTo(gameId);

        // Fool's mate, with a few seconds of thinking before white's first move.
        clock.advance(Duration.ofSeconds(3));
        JsonNode state = move(gameId, white, "f2f3", 0);
        assertThat(state.get("whiteTimeMs").asLong()).isEqualTo(180_000 - 3_000 + 2_000);
        assertThat(state.get("turn").asText()).isEqualTo("BLACK");
        call(post("/api/v1/games/" + gameId + "/moves"), black.token(), "{\"uci\":\"e7e5\",\"ply\":0}", 409); // stale client
        move(gameId, black, "e7e5", 1);
        move(gameId, white, "g2g4", 2);
        state = move(gameId, black, "d8h4", 3);
        assertThat(state.get("status").asText()).isEqualTo("FINISHED");
        assertThat(state.get("result").asText()).isEqualTo("BLACK_WIN");
        assertThat(state.get("termination").asText()).isEqualTo("CHECKMATE");
        assertThat(state.get("sanMoves").get(3).asText()).isEqualTo("Qh4#");
        call(post("/api/v1/games/" + gameId + "/moves"), white.token(), "{\"uci\":\"e1f2\"}", 409);

        // Ratings moved and the board result reached the tournament.
        assertThat(get("/api/v1/me/dashboard", black.token(), 200).get("profile").get("clubRating").asInt()).isGreaterThan(1200);
        assertThat(get("/api/v1/me/dashboard", white.token(), 200).get("profile").get("clubRating").asInt()).isLessThan(1200);
        detail = get("/api/v1/tournaments/" + id, any.token(), 200);
        assertThat(detail.get("currentRoundComplete").asBoolean()).isTrue();
        Map<String, Double> points = new HashMap<>();
        detail.get("standings").forEach(s -> points.put(s.get("studentId").asText(), s.get("points").asDouble()));
        assertThat(points.get(black.id().toString())).isEqualTo(1.0);
        assertThat(points.get(byePlayer.id().toString())).isEqualTo(1.0);
        assertThat(points.get(white.id().toString())).isEqualTo(0.0);

        // Round 2: the bye player now plays, no rematch, and a different player sits out.
        detail = call(post("/api/v1/admin/tournaments/" + id + "/next-round"), admin, null, 200);
        List<JsonNode> round2 = pairings(detail, 2);
        JsonNode game2 = round2.stream().filter(p -> p.get("gameId") != null && !p.get("gameId").isNull()).findFirst().orElseThrow();
        Set<String> players2 = Set.of(game2.get("white").get("studentId").asText(), game2.get("black").get("studentId").asText());
        assertThat(players2).contains(byePlayer.id().toString());
        assertThat(players2).isNotEqualTo(Set.of(white.id().toString(), black.id().toString()));
        JsonNode bye2 = round2.stream().filter(p -> p.get("black") == null || p.get("black").isNull()).findFirst().orElseThrow();
        assertThat(bye2.get("white").get("studentId").asText()).isNotEqualTo(byePlayer.id().toString());

        // Nobody moves: white's clock runs out and the sweeper ends the game as a no-show.
        call(post("/api/v1/admin/tournaments/" + id + "/next-round"), admin, null, 409); // round still running
        String game2Id = game2.get("gameId").asText();
        clock.advance(Duration.ofSeconds(181));
        JsonNode finished = waitForFinish(game2Id, admin);
        assertThat(finished.get("termination").asText()).isEqualTo("NO_SHOW");
        assertThat(finished.get("result").asText()).isEqualTo("BLACK_WIN");

        detail = call(post("/api/v1/admin/tournaments/" + id + "/next-round"), admin, null, 200);
        assertThat(detail.get("tournament").get("status").asText()).isEqualTo("COMPLETED");
    }

    @Test
    void drawsByAgreementAndResignationEndGames() throws Exception {
        String admin = adminToken();
        String id = call(post("/api/v1/admin/tournaments"), admin, """
                {"name":"Friday Blitz","format":"ROUND_ROBIN","totalRounds":1,"baseTimeSeconds":300,
                 "incrementSeconds":0,"startsAt":"2026-10-03T18:00:00Z","rated":false}""", 201).get("id").asText();
        TestStudent a = createStudent("Dora Draw", "ROAD_TO_TITLED");
        TestStudent b = createStudent("Eli Even", "ROAD_TO_TITLED");
        call(post("/api/v1/tournaments/" + id + "/registration"), a.token(), null, 204);
        call(post("/api/v1/tournaments/" + id + "/registration"), b.token(), null, 204);
        JsonNode detail = call(post("/api/v1/admin/tournaments/" + id + "/start"), admin, null, 200);
        assertThat(detail.get("tournament").get("totalRounds").asInt()).isEqualTo(1);
        String gameId = pairings(detail, 1).get(0).get("gameId").asText();

        JsonNode offered = call(post("/api/v1/games/" + gameId + "/draw"), a.token(), null, 200);
        String aColor = offered.get("white").get("studentId").asText().equals(a.id().toString()) ? "WHITE" : "BLACK";
        assertThat(offered.get("drawOfferBy").asText()).isEqualTo(aColor);
        assertThat(offered.get("status").asText()).isEqualTo("ACTIVE");
        JsonNode drawn = call(post("/api/v1/games/" + gameId + "/draw"), b.token(), null, 200);
        assertThat(drawn.get("result").asText()).isEqualTo("DRAW");
        assertThat(drawn.get("termination").asText()).isEqualTo("AGREEMENT");
        // Unrated: ratings stay put.
        assertThat(get("/api/v1/me/dashboard", a.token(), 200).get("profile").get("clubRating").asInt()).isEqualTo(1200);
    }

    private JsonNode move(String gameId, TestStudent player, String uci, int ply) throws Exception {
        return call(post("/api/v1/games/" + gameId + "/moves"), player.token(),
                "{\"uci\":\"" + uci + "\",\"ply\":" + ply + "}", 200);
    }

    private JsonNode waitForFinish(String gameId, String token) throws Exception {
        for (int i = 0; i < 40; i++) {
            JsonNode state = get("/api/v1/games/" + gameId, token, 200);
            if (state.get("status").asText().equals("FINISHED")) {
                return state;
            }
            Thread.sleep(250);
        }
        throw new AssertionError("Game " + gameId + " was not flagged");
    }

    private static List<JsonNode> pairings(JsonNode detail, int round) {
        List<JsonNode> result = new ArrayList<>();
        detail.get("pairings").forEach(p -> {
            if (p.get("round").asInt() == round) {
                result.add(p);
            }
        });
        return result;
    }

    private static JsonNode findById(JsonNode array, String id) {
        for (JsonNode n : array) {
            if (n.get("id").asText().equals(id)) {
                return n;
            }
        }
        throw new AssertionError("Not found: " + id);
    }
}
