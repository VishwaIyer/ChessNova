package com.chessnova.backend.payload;

import com.chessnova.backend.domain.Puzzle;
import jakarta.validation.constraints.*;

import java.util.List;
import java.util.UUID;

public final class PuzzlePayloads {
    public static final String UCI_PATTERN = "^[a-h][1-8][a-h][1-8][qrbn]?$";

    private PuzzlePayloads() {
    }

    /** {@code playerColor} is the side the student plays ("white" or "black"). */
    public record PuzzleResponse(UUID id, String fen, List<String> solution, String lastMove, int rating,
                                 List<String> themes, String playerColor) {
        public static PuzzleResponse from(Puzzle p) {
            String color = p.getFen().split(" ")[1].equals("w") ? "white" : "black";
            return new PuzzleResponse(p.getId(), p.getFen(), p.solutionMoves(), p.getLastMove(), p.getRating(),
                    p.themeList(), color);
        }
    }

    /** The student's own moves in order (not the replies), checked against the solution on the server. */
    public record PuzzleAttemptRequest(
            @NotNull @Size(max = 30) List<@Pattern(regexp = UCI_PATTERN) String> moves,
            @Min(0) @Max(3_600_000) int timeMs,
            UUID assignmentItemId) {
    }

    public record PuzzleAttemptResponse(boolean solved, int ratingBefore, int ratingAfter, int ratingChange,
                                        List<String> solution, boolean assignmentItemCompleted) {
    }

    public record PuzzleRequest(
            @NotBlank @Size(max = 100) String fen,
            @NotBlank @Size(max = 500) String solution,
            @Min(400) @Max(3200) int rating,
            @Size(max = 500) String themes,
            @Pattern(regexp = UCI_PATTERN) String lastMove) {
    }

    public record LichessImportRequest(@NotEmpty @Size(max = 50) List<@NotBlank @Size(max = 100) String> ids) {
    }

    public record ImportResult(int imported, int skipped, int failed, List<String> errors) {
    }
}
