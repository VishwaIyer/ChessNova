package com.chessnova.backend.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

/**
 * A live game between two students, played in real time inside ChessNova. The server is the source of
 * truth for the position and both clocks; clients only send moves and display what the server says.
 */
@Entity
@Table(name = "live_games")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Game {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "white_id", nullable = false)
    private StudentProfile white;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "black_id", nullable = false)
    private StudentProfile black;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "tournament_id")
    private Tournament tournament;

    @Column
    private Integer round;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private GameStatus status;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private GameResult result;

    @Enumerated(EnumType.STRING)
    @Column(length = 30)
    private Termination termination;

    @Column(name = "initial_fen", nullable = false, length = 100)
    private String initialFen;

    @Column(name = "current_fen", nullable = false, length = 100)
    private String currentFen;

    /** Space separated UCI moves from the initial position. */
    @Builder.Default
    @Column(nullable = false, columnDefinition = "text")
    private String moves = "";

    @Column(name = "base_time_ms", nullable = false)
    private long baseTimeMs;

    @Column(name = "increment_ms", nullable = false)
    private long incrementMs;

    /** Time left for white at {@link #turnStartedAt} (the running clock is not deducted until a move). */
    @Column(name = "white_time_ms", nullable = false)
    private long whiteTimeMs;

    @Column(name = "black_time_ms", nullable = false)
    private long blackTimeMs;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 5)
    private PlayerColor turn;

    @Column(name = "turn_started_at")
    private Instant turnStartedAt;

    /** When the side to move flags if it does not move. Null once the game is over. */
    @Column(name = "turn_deadline")
    private Instant turnDeadline;

    @Enumerated(EnumType.STRING)
    @Column(name = "draw_offer_by", length = 5)
    private PlayerColor drawOfferBy;

    @Builder.Default
    @Column(nullable = false)
    private boolean rated = true;

    @Column(name = "started_at")
    private Instant startedAt;

    @Column(name = "ended_at")
    private Instant endedAt;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    /** Optimistic locking: two simultaneous updates (a move and a flag) cannot both win. */
    @Version
    @Column(nullable = false)
    private long version;

    public List<String> moveList() {
        return moves == null || moves.isBlank() ? List.of() : Arrays.asList(moves.trim().split("\\s+"));
    }

    public long timeLeft(PlayerColor color) {
        return color == PlayerColor.WHITE ? whiteTimeMs : blackTimeMs;
    }

    public void setTimeLeft(PlayerColor color, long millis) {
        if (color == PlayerColor.WHITE) {
            whiteTimeMs = millis;
        } else {
            blackTimeMs = millis;
        }
    }

    public StudentProfile player(PlayerColor color) {
        return color == PlayerColor.WHITE ? white : black;
    }

    /** The colour this student plays in this game, or null if they are not a player. */
    public PlayerColor colorOf(UUID studentId) {
        if (studentId == null) {
            return null;
        }
        if (white.getId().equals(studentId)) {
            return PlayerColor.WHITE;
        }
        if (black.getId().equals(studentId)) {
            return PlayerColor.BLACK;
        }
        return null;
    }
}
