package com.chessnova.backend.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;
import org.hibernate.annotations.UpdateTimestamp;

import java.time.Instant;
import java.util.UUID;

@Entity
@Table(name = "student_profiles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class StudentProfile {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @OneToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "user_id", nullable = false, unique = true)
    private User user;

    @Enumerated(EnumType.STRING)
    @Column(nullable = false, length = 40)
    private Batch batch;

    /** Rating from live games played inside ChessNova. */
    @Builder.Default
    @Column(name = "club_rating", nullable = false)
    private int clubRating = 1200;

    @Builder.Default
    @Column(name = "puzzle_rating", nullable = false)
    private int puzzleRating = 1200;

    @Builder.Default
    @Column(name = "games_played", nullable = false)
    private int gamesPlayed = 0;

    @Builder.Default
    @Column(nullable = false)
    private int wins = 0;

    @Builder.Default
    @Column(nullable = false)
    private int losses = 0;

    @Builder.Default
    @Column(nullable = false)
    private int draws = 0;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    @UpdateTimestamp
    @Column(name = "updated_at", nullable = false)
    private Instant updatedAt;
}
