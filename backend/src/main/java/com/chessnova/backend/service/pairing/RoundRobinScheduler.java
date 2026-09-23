package com.chessnova.backend.service.pairing;

import java.util.ArrayList;
import java.util.List;
import java.util.UUID;

/**
 * Round robin ("all play all") using the circle method: player 1 stays fixed and everyone else rotates one
 * place each round. With an odd number of players an empty seat is added and whoever sits opposite it gets
 * a bye. Stateless: round N is always computed the same way from the seeded list.
 */
public final class RoundRobinScheduler {

    public static int roundsFor(int players) {
        return players % 2 == 0 ? players - 1 : players;
    }

    /** @param seeded players in seed order (seed 1 first); {@code round} starts at 1 */
    public List<Pairing> round(List<UUID> seeded, int round) {
        List<UUID> seats = new ArrayList<>(seeded);
        if (seats.size() % 2 == 1) {
            seats.add(null);
        }
        int n = seats.size();
        if (round < 1 || round > n - 1) {
            throw new IllegalArgumentException("Round " + round + " is outside 1.." + (n - 1));
        }
        // Rotate everyone except seat 0, (round - 1) times.
        List<UUID> rotating = new ArrayList<>(seats.subList(1, n));
        for (int r = 1; r < round; r++) {
            rotating.add(0, rotating.remove(rotating.size() - 1));
        }
        List<UUID> order = new ArrayList<>();
        order.add(seats.get(0));
        order.addAll(rotating);

        List<Pairing> boards = new ArrayList<>();
        Pairing bye = null;
        for (int i = 0; i < n / 2; i++) {
            UUID a = order.get(i);
            UUID b = order.get(n - 1 - i);
            if (a == null || b == null) {
                bye = new Pairing(a == null ? b : a, null);
                continue;
            }
            // Berger tables: the fixed player alternates colours by round; on other boards the upper seat
            // takes white. Combined with the rotation this keeps everyone's colours balanced.
            boolean aWhite = i == 0 ? round % 2 == 1 : true;
            boards.add(aWhite ? new Pairing(a, b) : new Pairing(b, a));
        }
        if (bye != null) {
            boards.add(bye);
        }
        return boards;
    }
}
