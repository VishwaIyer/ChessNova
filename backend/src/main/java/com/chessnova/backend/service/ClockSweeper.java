package com.chessnova.backend.service;

import com.chessnova.backend.domain.GameStatus;
import com.chessnova.backend.repository.GameRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.dao.OptimisticLockingFailureException;
import org.springframework.data.domain.PageRequest;
import org.springframework.scheduling.annotation.Scheduled;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.util.UUID;

/**
 * Twice a second, ends games where the player to move has run out of time. Moves that arrive late are
 * also caught in {@link GameService#move}, so a flag is never missed even if this runs a little behind.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class ClockSweeper {
    private final GameRepository games;
    private final GameService gameService;
    private final Clock clock;

    @Scheduled(fixedDelay = 500)
    public void sweep() {
        for (UUID id : games.findIdsPastDeadline(GameStatus.ACTIVE, clock.instant(), PageRequest.of(0, 200))) {
            try {
                gameService.flagIfDue(id);
            } catch (OptimisticLockingFailureException e) {
                log.debug("Game {} changed while flagging; will re-check next sweep", id);
            } catch (RuntimeException e) {
                log.error("Could not flag game {}", id, e);
            }
        }
    }
}
