package com.chessnova.backend.domain;

import jakarta.persistence.*;
import lombok.*;

import java.util.UUID;

/** One board in one round. A bye has a white player, no black player and result BYE. */
@Entity
@Table(name = "tournament_pairings")
@Getter
@Setter
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class TournamentPairing {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY, optional = false)
    @JoinColumn(name = "tournament_id", nullable = false)
    private Tournament tournament;

    @Column(nullable = false)
    private int round;

    @Column(nullable = false)
    private int board;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "white_id")
    private StudentProfile white;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "black_id")
    private StudentProfile black;

    @OneToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "game_id")
    private Game game;

    @Enumerated(EnumType.STRING)
    @Column(length = 20)
    private PairingResult result;

    public boolean isBye() {
        return black == null;
    }
}
