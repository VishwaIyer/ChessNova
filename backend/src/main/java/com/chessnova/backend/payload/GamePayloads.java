package com.chessnova.backend.payload;

import com.chessnova.backend.domain.*;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class GamePayloads {
    private GamePayloads() {
    }

    /** {@code ply} is how many moves the client has seen; a mismatch means the client is out of date. */
    public record MoveRequest(@NotBlank @Pattern(regexp = PuzzlePayloads.UCI_PATTERN) String uci, Integer ply) {
    }

    public record GamePlayer(UUID studentId, String name, int rating) {
        public static GamePlayer from(StudentProfile p) {
            return new GamePlayer(p.getId(), p.getUser().getFullName(), p.getClubRating());
        }
    }

    /**
     * Everything a client needs to draw a live game. Clocks are the time left when the current turn began
     * ({@code turnStartedAt}); the client subtracts the time since then for the side to move.
     */
    public record GameState(
            UUID id, UUID tournamentId, String tournamentName, Integer round,
            GamePlayer white, GamePlayer black,
            GameStatus status, GameResult result, Termination termination,
            String initialFen, String fen, List<String> moves, List<String> sanMoves,
            long whiteTimeMs, long blackTimeMs, PlayerColor turn, Instant turnStartedAt, Instant serverTime,
            PlayerColor drawOfferBy, long baseTimeMs, long incrementMs, boolean rated,
            Instant startedAt, Instant endedAt) {
    }

    public record GameSummary(
            UUID id, UUID tournamentId, String tournamentName, Integer round,
            GamePlayer white, GamePlayer black, GameStatus status, GameResult result, Termination termination,
            int moveCount, Instant startedAt, Instant endedAt) {

        public static GameSummary from(Game g) {
            Tournament t = g.getTournament();
            return new GameSummary(g.getId(), t == null ? null : t.getId(), t == null ? null : t.getName(),
                    g.getRound(), GamePlayer.from(g.getWhite()), GamePlayer.from(g.getBlack()), g.getStatus(),
                    g.getResult(), g.getTermination(), g.moveList().size(), g.getStartedAt(), g.getEndedAt());
        }
    }

    public record FairPlayEventRequest(@NotNull FairPlayEventType type, @Min(0) @Max(86_400_000) Long durationMs) {
    }

    /** Admin adjudication of a game that cannot finish normally. */
    public record GameResultRequest(@NotNull GameResult result) {
    }

    public record FairPlayReviewRequest(
            @NotNull UUID studentId,
            @DecimalMin("0") @DecimalMax("100") Double engineMatchPct,
            @DecimalMin("0") @DecimalMax("5000") Double avgCentipawnLoss,
            @Min(0) @Max(1000) Integer analyzedMoves,
            boolean flagged,
            @Size(max = 4000) String notes) {
    }

    public record MoveTiming(int ply, String uci, String san, long timeSpentMs, long clockAfterMs) {
    }

    public record ReviewResponse(Double engineMatchPct, Double avgCentipawnLoss, Integer analyzedMoves,
                                 boolean flagged, String notes, String reviewedBy, Instant createdAt) {
        public static ReviewResponse from(FairPlayReview r) {
            return r == null ? null : new ReviewResponse(r.getEngineMatchPct(), r.getAvgCentipawnLoss(),
                    r.getAnalyzedMoves(), r.isFlagged(), r.getNotes(),
                    r.getReviewedBy() == null ? null : r.getReviewedBy().getFullName(), r.getCreatedAt());
        }
    }

    public record PlayerFairPlay(UUID studentId, String name, int focusLostCount, long focusLostTotalMs,
                                 int secondTabCount, int moves, long avgMoveTimeMs, long moveTimeStdDevMs,
                                 ReviewResponse review) {
    }

    public record FairPlayEventResponse(UUID studentId, FairPlayEventType type, Long durationMs, Instant at) {
    }

    public record FairPlayReport(GameState game, List<MoveTiming> moves, PlayerFairPlay white, PlayerFairPlay black,
                                 List<FairPlayEventResponse> events) {
    }

    /** A row in the admin's list of games, with the fair-play signals at a glance. */
    public record AdminGameRow(GameSummary game, int whiteFocusLost, long whiteAwayMs, int blackFocusLost,
                               long blackAwayMs, boolean reviewed, boolean flagged) {
    }
}
