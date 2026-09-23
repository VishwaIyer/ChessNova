package com.chessnova.backend.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.UUID;

/** An admin's verdict on one player's game, including the engine comparison run in the admin's browser. */
@Entity
@Table(name = "fair_play_reviews")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class FairPlayReview {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "game_id", nullable = false)
    private Game game;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "student_id", nullable = false)
    private StudentProfile student;

    /** Share of the player's moves that matched the engine's first choice. */
    @Column(name = "engine_match_pct")
    private Double engineMatchPct;

    @Column(name = "avg_centipawn_loss")
    private Double avgCentipawnLoss;

    @Column(name = "analyzed_moves")
    private Integer analyzedMoves;

    @Column(nullable = false)
    private boolean flagged;

    @Column(columnDefinition = "text")
    private String notes;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewed_by")
    private User reviewedBy;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;
}
