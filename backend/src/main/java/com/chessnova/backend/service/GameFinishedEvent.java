package com.chessnova.backend.service;

import com.chessnova.backend.domain.GameResult;

import java.util.UUID;

/** Published inside the transaction that ends a game, so tournament standings update in the same commit. */
public record GameFinishedEvent(UUID gameId, GameResult result) {
}
