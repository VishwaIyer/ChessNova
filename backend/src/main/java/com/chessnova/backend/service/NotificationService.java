package com.chessnova.backend.service;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.payload.ChatPayloads.ChatEvent;
import com.chessnova.backend.payload.GamePayloads.GameState;
import lombok.RequiredArgsConstructor;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.stereotype.Service;
import org.springframework.transaction.support.TransactionSynchronization;
import org.springframework.transaction.support.TransactionSynchronizationManager;

import java.util.Map;
import java.util.UUID;

/**
 * Pushes real-time updates over WebSocket (STOMP). Messages are sent only after the database transaction
 * commits, so a client that reacts by reloading always sees the new data.
 *
 * <p>Topics: /topic/games/{id} (game state), /topic/chat/{batch} (class chat), /topic/tournaments/{id}
 * (something changed, reload), and the per-user queue /user/queue/games (a new game has started for you).
 */
@Service
@RequiredArgsConstructor
public class NotificationService {
    private final SimpMessagingTemplate messaging;

    public void gameUpdated(GameState state) {
        afterCommit(() -> messaging.convertAndSend("/topic/games/" + state.id(), state));
    }

    public void chat(Batch batch, ChatEvent event) {
        afterCommit(() -> messaging.convertAndSend("/topic/chat/" + batch.name(), event));
    }

    public void tournamentUpdated(UUID tournamentId) {
        afterCommit(() -> messaging.convertAndSend("/topic/tournaments/" + tournamentId,
                Map.of("type", "UPDATED", "tournamentId", tournamentId)));
    }

    public void gameStartedFor(UUID userId, UUID gameId) {
        afterCommit(() -> messaging.convertAndSendToUser(userId.toString(), "/queue/games",
                Map.of("type", "GAME_STARTED", "gameId", gameId)));
    }

    private void afterCommit(Runnable action) {
        if (TransactionSynchronizationManager.isSynchronizationActive()) {
            TransactionSynchronizationManager.registerSynchronization(new TransactionSynchronization() {
                @Override
                public void afterCommit() {
                    action.run();
                }
            });
        } else {
            action.run();
        }
    }
}
