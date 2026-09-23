package com.chessnova.backend.payload;

import com.chessnova.backend.domain.*;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class TournamentPayloads {
    private TournamentPayloads() {
    }

    /** For round robin, {@code totalRounds} is ignored: it follows from the number of players. */
    public record TournamentRequest(
            @NotBlank @Size(max = 200) String name,
            @Size(max = 4000) String description,
            @NotNull TournamentFormat format,
            @Min(1) @Max(15) int totalRounds,
            @Min(60) @Max(10_800) int baseTimeSeconds,
            @Min(0) @Max(180) int incrementSeconds,
            @NotNull Instant startsAt,
            boolean rated) {
    }

    public record TournamentSummary(UUID id, String name, String description, TournamentFormat format,
                                    TournamentStatus status, int totalRounds, int currentRound, int baseTimeSeconds,
                                    int incrementSeconds, Instant startsAt, boolean rated, long playerCount,
                                    boolean registered) {
        public static TournamentSummary from(Tournament t, long playerCount, boolean registered) {
            return new TournamentSummary(t.getId(), t.getName(), t.getDescription(), t.getFormat(), t.getStatus(),
                    t.getTotalRounds(), t.getCurrentRound(), t.getBaseTimeSeconds(), t.getIncrementSeconds(),
                    t.getStartsAt(), t.isRated(), playerCount, registered);
        }
    }

    public record PlayerRef(UUID studentId, String name, Batch batch, int rating) {
        public static PlayerRef from(StudentProfile p) {
            return p == null ? null
                    : new PlayerRef(p.getId(), p.getUser().getFullName(), p.getBatch(), p.getClubRating());
        }
    }

    public record PairingResponse(UUID id, int round, int board, PlayerRef white, PlayerRef black, UUID gameId,
                                  PairingResult result, GameStatus gameStatus) {
        public static PairingResponse from(TournamentPairing p) {
            Game g = p.getGame();
            return new PairingResponse(p.getId(), p.getRound(), p.getBoard(), PlayerRef.from(p.getWhite()),
                    PlayerRef.from(p.getBlack()), g == null ? null : g.getId(), p.getResult(),
                    g == null ? null : g.getStatus());
        }
    }

    public record TournamentDetail(TournamentSummary tournament, List<PlayerRef> players,
                                   List<TournamentStanding> standings, List<PairingResponse> pairings,
                                   UUID myActiveGameId, boolean currentRoundComplete) {
    }

    public record PairingResultRequest(@NotNull PairingResult result) {
    }
}
