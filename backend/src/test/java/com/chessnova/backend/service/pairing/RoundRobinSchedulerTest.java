package com.chessnova.backend.service.pairing;

import org.junit.jupiter.params.ParameterizedTest;
import org.junit.jupiter.params.provider.ValueSource;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;

class RoundRobinSchedulerTest {
    private final RoundRobinScheduler scheduler = new RoundRobinScheduler();

    @ParameterizedTest
    @ValueSource(ints = {2, 3, 4, 5, 6, 7, 8, 10})
    void everyPairMeetsExactlyOnce(int n) {
        List<UUID> players = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            players.add(UUID.randomUUID());
        }
        Map<Set<UUID>, Integer> meetings = new HashMap<>();
        Map<UUID, Integer> byes = new HashMap<>();
        Map<UUID, Integer> whites = new HashMap<>();
        int rounds = RoundRobinScheduler.roundsFor(n);
        for (int round = 1; round <= rounds; round++) {
            Set<UUID> seenThisRound = new HashSet<>();
            for (Pairing p : scheduler.round(players, round)) {
                assertThat(seenThisRound.add(p.white())).isTrue();
                if (p.isBye()) {
                    byes.merge(p.white(), 1, Integer::sum);
                    continue;
                }
                assertThat(seenThisRound.add(p.black())).isTrue();
                meetings.merge(Set.of(p.white(), p.black()), 1, Integer::sum);
                whites.merge(p.white(), 1, Integer::sum);
            }
            assertThat(seenThisRound).hasSize(n);
        }
        assertThat(meetings).hasSize(n * (n - 1) / 2);
        assertThat(meetings.values()).allMatch(count -> count == 1);
        if (n % 2 == 1) {
            assertThat(byes).hasSize(n);
            assertThat(byes.values()).allMatch(count -> count == 1);
        }
        // Colours are roughly balanced: nobody has white in every game.
        int gamesEach = n % 2 == 0 ? n - 1 : n - 1;
        assertThat(whites.values()).allMatch(w -> w < gamesEach || gamesEach == 1);
    }
}
