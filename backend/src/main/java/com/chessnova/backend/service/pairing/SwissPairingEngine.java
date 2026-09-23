package com.chessnova.backend.service.pairing;

import com.chessnova.backend.domain.PlayerColor;

import java.util.*;

/**
 * Swiss pairings, close to the FIDE "Dutch" system but kept simple enough to read:
 * <ol>
 *   <li>Rank players by points, then rating, then seed.</li>
 *   <li>With an odd number of players, the lowest-ranked player who has not had a bye gets one.</li>
 *   <li>Pair from the top: each player prefers an opponent from the middle of their own score group
 *       (top half meets bottom half), then lower groups. Nobody meets the same opponent twice. If a choice
 *       leaves the rest unpairable, the search backtracks and tries the next candidate.</li>
 *   <li>Colours even out each player's white/black balance and alternate where possible.</li>
 * </ol>
 * If no rematch-free pairing exists (tiny events with many rounds), rematches are allowed as a last resort.
 */
public final class SwissPairingEngine {

    public List<Pairing> pair(List<PairingPlayer> players, int round) {
        List<PairingPlayer> ranked = new ArrayList<>(players);
        ranked.sort(RANKING);

        List<Pairing> result = tryPair(ranked, round, true);
        if (result == null) {
            result = tryPair(ranked, round, false);
        }
        if (result == null) {
            throw new IllegalStateException("Could not pair " + players.size() + " players");
        }
        return result;
    }

    static final Comparator<PairingPlayer> RANKING = Comparator
            .comparingDouble(PairingPlayer::points).reversed()
            .thenComparing(Comparator.comparingInt(PairingPlayer::rating).reversed())
            .thenComparingInt(PairingPlayer::seed);

    private List<Pairing> tryPair(List<PairingPlayer> ranked, int round, boolean avoidRematches) {
        if (ranked.size() % 2 == 0) {
            return pairAll(ranked, round, avoidRematches, null);
        }
        // Try bye candidates from the bottom; prefer players who have not had a bye yet.
        List<PairingPlayer> byeOrder = new ArrayList<>(ranked);
        Collections.reverse(byeOrder);
        byeOrder.sort(Comparator.comparing(PairingPlayer::hadBye)); // stable: keeps bottom-first order
        for (PairingPlayer bye : byeOrder) {
            List<PairingPlayer> rest = new ArrayList<>(ranked);
            rest.remove(bye);
            List<Pairing> paired = pairAll(rest, round, avoidRematches, bye);
            if (paired != null) {
                return paired;
            }
        }
        return null;
    }

    private List<Pairing> pairAll(List<PairingPlayer> ranked, int round, boolean avoidRematches, PairingPlayer bye) {
        List<PairingPlayer[]> pairs = new ArrayList<>();
        if (!search(new ArrayList<>(ranked), avoidRematches, pairs)) {
            return null;
        }
        List<Pairing> boards = new ArrayList<>();
        for (int i = 0; i < pairs.size(); i++) {
            boards.add(assignColors(pairs.get(i)[0], pairs.get(i)[1], round, i + 1));
        }
        if (bye != null) {
            boards.add(new Pairing(bye.id(), null));
        }
        return boards;
    }

    /** Depth-first search with backtracking; {@code remaining} is in ranking order. */
    private boolean search(List<PairingPlayer> remaining, boolean avoidRematches, List<PairingPlayer[]> out) {
        if (remaining.isEmpty()) {
            return true;
        }
        PairingPlayer top = remaining.get(0);
        for (PairingPlayer candidate : candidates(top, remaining)) {
            if (avoidRematches && top.opponents().contains(candidate.id())) {
                continue;
            }
            List<PairingPlayer> rest = new ArrayList<>(remaining);
            rest.remove(top);
            rest.remove(candidate);
            out.add(new PairingPlayer[]{top, candidate});
            if (search(rest, avoidRematches, out)) {
                return true;
            }
            out.remove(out.size() - 1);
        }
        return false;
    }

    /** Opponent preference for the highest-ranked unpaired player: middle of own score group first. */
    private List<PairingPlayer> candidates(PairingPlayer top, List<PairingPlayer> remaining) {
        List<PairingPlayer> group = new ArrayList<>();
        List<PairingPlayer> lower = new ArrayList<>();
        for (PairingPlayer p : remaining) {
            if (p == top) {
                continue;
            }
            (p.points() == top.points() ? group : lower).add(p);
        }
        // Group with "top" at index 0 has size group.size() + 1; the Dutch opponent sits half-way down.
        int half = (group.size() + 1) / 2;
        List<PairingPlayer> ordered = new ArrayList<>();
        for (int i = half - 1; i < group.size(); i++) {
            if (i >= 0) {
                ordered.add(group.get(i));
            }
        }
        for (int i = Math.min(half - 2, group.size() - 1); i >= 0; i--) {
            ordered.add(group.get(i));
        }
        ordered.addAll(lower);
        return ordered;
    }

    private Pairing assignColors(PairingPlayer higher, PairingPlayer lower, int round, int board) {
        boolean higherWhite;
        if (higher.colorBalance() != lower.colorBalance()) {
            higherWhite = higher.colorBalance() < lower.colorBalance();
        } else if (higher.lastColor() != null && higher.lastColor() != lower.lastColor()) {
            higherWhite = higher.lastColor() == PlayerColor.BLACK;
        } else if (higher.lastColor() != null) {
            // Both had the same colour last time: the higher-ranked player gets their due colour.
            higherWhite = higher.lastColor() == PlayerColor.BLACK;
        } else {
            // First round: alternate down the boards, top board's higher seed takes white.
            higherWhite = board % 2 == 1;
        }
        return higherWhite ? new Pairing(higher.id(), lower.id()) : new Pairing(lower.id(), higher.id());
    }
}
