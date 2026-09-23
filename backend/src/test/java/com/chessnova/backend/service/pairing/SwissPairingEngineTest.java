package com.chessnova.backend.service.pairing;

import com.chessnova.backend.domain.PlayerColor;
import org.junit.jupiter.api.Test;

import java.util.*;

import static org.assertj.core.api.Assertions.assertThat;

class SwissPairingEngineTest {
    private final SwissPairingEngine engine = new SwissPairingEngine();

    @Test
    void roundOnePairsTopHalfAgainstBottomHalf() {
        List<PairingPlayer> players = seeded(6);
        List<Pairing> boards = engine.pair(players, 1);

        assertThat(boards).hasSize(3);
        // Seeds 1v4, 2v5, 3v6 in some colour order.
        assertThat(opponentsOf(boards, players.get(0).id())).isEqualTo(players.get(3).id());
        assertThat(opponentsOf(boards, players.get(1).id())).isEqualTo(players.get(4).id());
        assertThat(opponentsOf(boards, players.get(2).id())).isEqualTo(players.get(5).id());
        // Colours alternate down the boards in round one.
        assertThat(boards.get(0).white()).isEqualTo(players.get(0).id());
        assertThat(boards.get(1).black()).isEqualTo(players.get(1).id());
    }

    @Test
    void oddFieldGivesTheLowestPlayerABye() {
        List<PairingPlayer> players = seeded(5);
        List<Pairing> boards = engine.pair(players, 1);

        List<Pairing> byes = boards.stream().filter(Pairing::isBye).toList();
        assertThat(byes).hasSize(1);
        assertThat(byes.get(0).white()).isEqualTo(players.get(4).id());
    }

    @Test
    void aPlayerDoesNotGetASecondBye() {
        List<PairingPlayer> players = new ArrayList<>(seeded(3));
        PairingPlayer lowest = players.get(2);
        players.set(2, new PairingPlayer(lowest.id(), 1.0, lowest.rating(), lowest.seed(), Set.of(), 0, null, true));

        Pairing bye = engine.pair(players, 2).stream().filter(Pairing::isBye).findFirst().orElseThrow();
        assertThat(bye.white()).isNotEqualTo(lowest.id());
    }

    @Test
    void playersNeverMeetTwiceWhenAvoidable() {
        List<PairingPlayer> players = seeded(4);
        UUID a = players.get(0).id(), b = players.get(1).id(), c = players.get(2).id(), d = players.get(3).id();
        // Round 1 was a-c and b-d; a and b won. The natural round 2 pairing a-b is fine, c-d is fine.
        List<PairingPlayer> afterRound1 = List.of(
                new PairingPlayer(a, 1, 2000, 1, Set.of(c), 1, PlayerColor.WHITE, false),
                new PairingPlayer(b, 1, 1900, 2, Set.of(d), -1, PlayerColor.BLACK, false),
                new PairingPlayer(c, 0, 1800, 3, Set.of(a), -1, PlayerColor.BLACK, false),
                new PairingPlayer(d, 0, 1700, 4, Set.of(b), 1, PlayerColor.WHITE, false));
        List<Pairing> boards = engine.pair(afterRound1, 2);
        assertThat(opponentsOf(boards, a)).isEqualTo(b);
        assertThat(opponentsOf(boards, c)).isEqualTo(d);
        // Colour balance: a had white, b had black, so b gets white now.
        Pairing top = boards.stream().filter(p -> p.white().equals(a) || p.black().equals(a)).findFirst().orElseThrow();
        assertThat(top.white()).isEqualTo(b);
    }

    @Test
    void rematchIsAvoidedByBacktracking() {
        List<PairingPlayer> players = seeded(4);
        UUID a = players.get(0).id(), b = players.get(1).id(), c = players.get(2).id(), d = players.get(3).id();
        // Everyone on the same score; a already played b, c already played d.
        List<PairingPlayer> state = List.of(
                new PairingPlayer(a, 1, 2000, 1, Set.of(b), 0, null, false),
                new PairingPlayer(b, 1, 1900, 2, Set.of(a), 0, null, false),
                new PairingPlayer(c, 1, 1800, 3, Set.of(d), 0, null, false),
                new PairingPlayer(d, 1, 1700, 4, Set.of(c), 0, null, false));
        List<Pairing> boards = engine.pair(state, 2);
        for (Pairing p : boards) {
            PairingPlayer white = state.stream().filter(s -> s.id().equals(p.white())).findFirst().orElseThrow();
            assertThat(white.opponents()).doesNotContain(p.black());
        }
    }

    @Test
    void everyoneIsPairedExactlyOnce() {
        List<PairingPlayer> players = seeded(11);
        List<Pairing> boards = engine.pair(players, 1);
        Set<UUID> seen = new HashSet<>();
        for (Pairing p : boards) {
            assertThat(seen.add(p.white())).isTrue();
            if (!p.isBye()) {
                assertThat(seen.add(p.black())).isTrue();
            }
        }
        assertThat(seen).hasSize(11);
    }

    private static List<PairingPlayer> seeded(int n) {
        List<PairingPlayer> players = new ArrayList<>();
        for (int i = 0; i < n; i++) {
            players.add(new PairingPlayer(UUID.randomUUID(), 0, 2000 - i * 50, i + 1, Set.of(), 0, null, false));
        }
        return players;
    }

    private static UUID opponentsOf(List<Pairing> boards, UUID player) {
        for (Pairing p : boards) {
            if (player.equals(p.white())) {
                return p.black();
            }
            if (player.equals(p.black())) {
                return p.white();
            }
        }
        return null;
    }
}
