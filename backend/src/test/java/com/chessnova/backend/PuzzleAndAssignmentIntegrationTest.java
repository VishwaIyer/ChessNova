package com.chessnova.backend;

import com.chessnova.backend.support.IntegrationTestBase;
import com.fasterxml.jackson.databind.JsonNode;
import org.junit.jupiter.api.Test;
import org.springframework.mock.web.MockMultipartFile;

import java.nio.charset.StandardCharsets;

import static org.assertj.core.api.Assertions.assertThat;
import static org.springframework.test.web.servlet.request.MockMvcRequestBuilders.*;

/** Puzzle import, solving on the server, admin-set assignments and trainer progress. */
class PuzzleAndAssignmentIntegrationTest extends IntegrationTestBase {

    // Lichess database format: the FEN is before the opponent's move, which is the first of Moves.
    private static final String CSV = """
            PuzzleId,FEN,Moves,Rating,RatingDeviation,Popularity,NbPlays,Themes,GameUrl,OpeningTags
            T0001,r1bqkbnr/pppp1ppp/2n5/4p3/2B1P3/5Q2/PPPP1PPP/RNB1K1NR b KQkq - 3 3,c6d4 f3f7,650,75,90,100,mate mateIn1 opening short,https://lichess.org/test1,
            T0002,6k1/5ppp/8/8/8/8/5PPP/3R2K1 b - - 0 1,g8h8 d1d8,700,75,90,100,mate mateIn1 backRankMate endgame,https://lichess.org/test2,
            BAD01,8/8/8/8/8/8/8/K6k w - - 0 1,a1a3 h1h2,1000,75,90,100,endgame,https://lichess.org/test3,
            """;

    @Test
    void puzzlesAreImportedSolvedOnTheServerAndCompleteAssignments() throws Exception {
        String admin = adminToken();
        JsonNode imported = upload(admin);
        assertThat(imported.get("imported").asInt()).isEqualTo(2);
        assertThat(imported.get("failed").asInt()).isEqualTo(1);
        assertThat(upload(admin).get("skipped").asInt()).isEqualTo(2); // no duplicates

        JsonNode bank = get("/api/v1/admin/puzzles?theme=backRankMate", admin, 200);
        assertThat(bank.get("content")).hasSize(1);
        JsonNode backRank = bank.get("content").get(0);
        assertThat(backRank.get("fen").asText()).startsWith("7k/5ppp");
        assertThat(backRank.get("lastMove").asText()).isEqualTo("g8h8");
        assertThat(backRank.get("playerColor").asText()).isEqualTo("white");
        String puzzleId = backRank.get("id").asText();

        TestStudent titled = createStudent("Puzzle Solver", "ROAD_TO_TITLED");
        TestStudent fide = createStudent("Other Batch", "ROAD_TO_FIDE_RATED");
        JsonNode assignment = call(post("/api/v1/admin/assignments"), admin, """
                {"title":"Back rank week","batch":"ROAD_TO_TITLED","dueAt":"2026-10-08T18:00:00Z",
                 "items":[{"type":"PUZZLE","ref":"%s"},{"type":"ENDGAME_POSITION","ref":"kpk-001","title":"Opposition"}]}"""
                .formatted(puzzleId), 201);
        String assignmentId = assignment.get("id").asText();
        String puzzleItemId = assignment.get("items").get(0).get("id").asText();
        String endgameItemId = assignment.get("items").get(1).get("id").asText();
        assertThat(assignment.get("items").get(0).get("title").asText()).startsWith("Puzzle (700)");

        // Only the targeted batch sees it.
        assertThat(get("/api/v1/me/assignments", fide.token(), 200).toString()).doesNotContain("Back rank week");
        call(post("/api/v1/me/assignments/items/" + endgameItemId + "/complete"), fide.token(), null, 404);

        // A wrong answer is recorded and costs rating; the right one completes the assignment item.
        JsonNode wrong = call(post("/api/v1/puzzles/" + puzzleId + "/attempts"), titled.token(),
                "{\"moves\":[\"d1d7\"],\"timeMs\":4000}", 200);
        assertThat(wrong.get("solved").asBoolean()).isFalse();
        assertThat(wrong.get("ratingChange").asInt()).isNegative();
        JsonNode right = call(post("/api/v1/puzzles/" + puzzleId + "/attempts"), titled.token(),
                "{\"moves\":[\"d1d8\"],\"timeMs\":6000,\"assignmentItemId\":\"" + puzzleItemId + "\"}", 200);
        assertThat(right.get("solved").asBoolean()).isTrue();
        assertThat(right.get("assignmentItemCompleted").asBoolean()).isTrue();

        // Puzzle items cannot be ticked off by hand; other items can.
        call(post("/api/v1/me/assignments/items/" + puzzleItemId + "/complete"), titled.token(), null, 400);
        call(post("/api/v1/me/assignments/items/" + endgameItemId + "/complete"), titled.token(), null, 204);
        JsonNode mine = get("/api/v1/me/assignments", titled.token(), 200).get(0);
        assertThat(mine.get("completedCount").asInt()).isEqualTo(2);

        JsonNode progress = get("/api/v1/admin/assignments/" + assignmentId + "/progress", admin, 200);
        progress.get("students").forEach(s -> {
            if (s.get("studentId").asText().equals(titled.id().toString())) {
                assertThat(s.get("completed").asInt()).isEqualTo(2);
            }
        });

        JsonNode dashboard = get("/api/v1/me/dashboard", titled.token(), 200);
        assertThat(dashboard.get("puzzles").get("attempted").asInt()).isEqualTo(2);
        assertThat(dashboard.get("puzzles").get("solved").asInt()).isEqualTo(1);
        assertThat(dashboard.get("puzzles").get("solvedToday").asInt()).isEqualTo(1);
        assertThat(dashboard.get("assignments").get("completedItems").asInt()).isGreaterThanOrEqualTo(2);

        // The next puzzle is one the student has not tried yet.
        JsonNode next = get("/api/v1/puzzles/next", titled.token(), 200);
        assertThat(next.get("id").asText()).isNotEqualTo(puzzleId);
    }

    @Test
    void trainerProgressIsStoredPerStudent() throws Exception {
        TestStudent a = createStudent("Progress One", "ROAD_TO_TITLED");
        TestStudent b = createStudent("Progress Two", "ROAD_TO_TITLED");
        call(put("/api/v1/me/progress/OPENINGS"), a.token(), "{\"ruy-morphy\":{\"memoryScore\":80}}", 200);
        assertThat(get("/api/v1/me/progress/OPENINGS", a.token(), 200).get("data").get("ruy-morphy").get("memoryScore").asInt())
                .isEqualTo(80);
        assertThat(get("/api/v1/me/progress/OPENINGS", b.token(), 200).get("data").size()).isZero();
        call(put("/api/v1/me/progress/OPENINGS"), a.token(), "[1,2,3]", 400);
    }

    private JsonNode upload(String admin) throws Exception {
        MockMultipartFile file = new MockMultipartFile("file", "puzzles.csv", "text/csv", CSV.getBytes(StandardCharsets.UTF_8));
        return call(multipart("/api/v1/admin/puzzles/import/csv").file(file), admin, null, 200);
    }
}
