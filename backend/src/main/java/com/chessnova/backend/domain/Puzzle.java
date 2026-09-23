package com.chessnova.backend.domain;

import jakarta.persistence.*;
import lombok.*;
import org.hibernate.annotations.CreationTimestamp;

import java.time.Instant;
import java.util.Arrays;
import java.util.List;
import java.util.UUID;

@Entity
@Table(name = "puzzles")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Puzzle {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    /** Position the student has to solve (student to move). */
    @Column(nullable = false, length = 100)
    private String fen;

    /** Space separated UCI moves: student, reply, student, ... */
    @Column(nullable = false, length = 500)
    private String solution;

    /** The opponent move that led to {@link #fen}, highlighted on the board. */
    @Column(name = "last_move", length = 5)
    private String lastMove;

    @Column(nullable = false)
    private int rating;

    /** Space separated Lichess theme names, e.g. "fork middlegame short". */
    @Builder.Default
    @Column(nullable = false, length = 500)
    private String themes = "";

    /** Where the puzzle came from, e.g. "lichess:00sHx". Prevents importing the same puzzle twice. */
    @Column(unique = true, length = 100)
    private String source;

    @CreationTimestamp
    @Column(name = "created_at", nullable = false, updatable = false)
    private Instant createdAt;

    public List<String> solutionMoves() {
        return Arrays.stream(solution.trim().split("\\s+")).filter(s -> !s.isEmpty()).toList();
    }

    public List<String> themeList() {
        return Arrays.stream(themes.trim().split("\\s+")).filter(s -> !s.isEmpty()).toList();
    }
}
