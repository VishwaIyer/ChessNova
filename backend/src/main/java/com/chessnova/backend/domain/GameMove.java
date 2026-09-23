package com.chessnova.backend.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

/** One move of a live game with its timing, used for game review and fair-play analysis. */
@Entity
@Table(name = "game_moves")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class GameMove {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id", nullable = false)
    private Game game;

    /** 1 for white's first move, 2 for black's reply, ... */
    @Column(nullable = false)
    private int ply;

    @Column(nullable = false, length = 5)
    private String uci;

    @Column(nullable = false, length = 10)
    private String san;

    @Column(name = "time_spent_ms", nullable = false)
    private long timeSpentMs;

    @Column(name = "clock_after_ms", nullable = false)
    private long clockAfterMs;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
