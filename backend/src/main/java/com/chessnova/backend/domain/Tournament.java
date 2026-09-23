package com.chessnova.backend.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

/** Tournaments are open to students of every batch; games are played live inside ChessNova. */
@Entity
@Table(name = "tournaments")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Tournament {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(nullable = false, length = 200)
    private String name;

    @Column(columnDefinition = "text")
    private String description;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TournamentFormat format;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 20)
    private TournamentStatus status;

    /** Planned rounds for Swiss; recalculated from the player count when a round robin starts. */
    @Column(name = "total_rounds", nullable = false)
    private int totalRounds;

    @Builder.Default
    @Column(name = "current_round", nullable = false)
    private int currentRound = 0;

    @Column(name = "base_time_seconds", nullable = false)
    private int baseTimeSeconds;

    @Column(name = "increment_seconds", nullable = false)
    private int incrementSeconds;

    @Column(name = "starts_at", nullable = false)
    private Instant startsAt;

    @Builder.Default
    @Column(nullable = false)
    private boolean rated = true;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
