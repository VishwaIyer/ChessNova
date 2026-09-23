package com.chessnova.backend.service.pairing;

import com.chessnova.backend.domain.PlayerColor;

import java.util.Set;
import java.util.UUID;

/**
 * What the pairing engines need to know about a player before a round.
 *
 * @param colorBalance games with white minus games with black so far
 * @param lastColor    colour of the most recent game, or null before the first game
 */
public record PairingPlayer(UUID id, double points, int rating, int seed, Set<UUID> opponents,
                            int colorBalance, PlayerColor lastColor, boolean hadBye) {
}
