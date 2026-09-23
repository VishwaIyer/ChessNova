package com.chessnova.backend.domain;

import java.util.UUID;

/**
 * A player's place in a tournament, calculated from the pairings (not stored).
 *
 * @param buchholz sum of the points of every opponent faced, the usual Swiss tie-break
 */
public record TournamentStanding(
        int rank,
        UUID studentId,
        String name,
        Batch batch,
        int rating,
        double points,
        double buchholz,
        int gamesPlayed,
        int wins,
        int draws,
        int losses) {
}
