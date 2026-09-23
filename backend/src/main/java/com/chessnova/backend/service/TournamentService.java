package com.chessnova.backend.service;

import com.chessnova.backend.domain.*;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.TournamentPayloads.*;
import com.chessnova.backend.repository.*;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.pairing.*;
import lombok.RequiredArgsConstructor;
import org.springframework.context.event.EventListener;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;
import java.util.stream.Collectors;

/**
 * Tournaments are visible to every student, and students from both batches can play in the same event.
 * Admins create them, start them and start each following round; games are live {@link Game}s.
 */
@Service
@RequiredArgsConstructor
public class TournamentService {
    private final TournamentRepository tournaments;
    private final TournamentRegistrationRepository registrations;
    private final TournamentPairingRepository pairings;
    private final StudentProfileRepository students;
    private final GameService gameService;
    private final NotificationService notifications;
    private final SwissPairingEngine swiss = new SwissPairingEngine();
    private final RoundRobinScheduler roundRobin = new RoundRobinScheduler();

    // ----- reading ---------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<TournamentSummary> list(UserDetailsImpl user) {
        Map<UUID, Long> counts = new HashMap<>();
        for (Object[] row : registrations.countPerTournament()) {
            counts.put((UUID) row[0], (Long) row[1]);
        }
        Set<UUID> mine = user.getStudentId() == null ? Set.of()
                : new HashSet<>(registrations.findTournamentIdsForStudent(user.getStudentId()));
        return tournaments.findAllByOrderByStartsAtDesc().stream()
                .map(t -> TournamentSummary.from(t, counts.getOrDefault(t.getId(), 0L), mine.contains(t.getId())))
                .toList();
    }

    @Transactional(readOnly = true)
    public TournamentDetail detail(UUID tournamentId, UserDetailsImpl user) {
        Tournament t = load(tournamentId);
        List<TournamentRegistration> regs = registrations.findWithStudents(tournamentId);
        List<TournamentPairing> allPairings = pairings.findAllWithPlayers(tournamentId);
        UUID me = user.getStudentId();
        boolean registered = me != null && regs.stream().anyMatch(r -> r.getStudent().getId().equals(me));

        UUID myActiveGame = allPairings.stream()
                .filter(p -> p.getGame() != null && p.getGame().getStatus() == GameStatus.ACTIVE)
                .filter(p -> me != null && (me.equals(idOf(p.getWhite())) || me.equals(idOf(p.getBlack()))))
                .map(p -> p.getGame().getId())
                .findFirst().orElse(null);

        boolean roundComplete = t.getCurrentRound() > 0 && allPairings.stream()
                .filter(p -> p.getRound() == t.getCurrentRound())
                .allMatch(p -> p.getResult() != null);

        return new TournamentDetail(
                TournamentSummary.from(t, regs.size(), registered),
                regs.stream().map(r -> PlayerRef.from(r.getStudent())).toList(),
                standings(regs, allPairings),
                allPairings.stream().map(PairingResponse::from).toList(),
                myActiveGame,
                roundComplete);
    }

    // ----- students ---------------------------------------------------------------------------------

    @Transactional
    public void register(UUID tournamentId, UserDetailsImpl user) {
        UUID studentId = user.requireStudentId();
        Tournament t = load(tournamentId);
        requireStatus(t, TournamentStatus.UPCOMING, "Registration is closed");
        if (registrations.findByTournamentIdAndStudentId(tournamentId, studentId).isPresent()) {
            return;
        }
        registrations.save(TournamentRegistration.builder()
                .tournament(t)
                .student(students.getReferenceById(studentId))
                .build());
        notifications.tournamentUpdated(tournamentId);
    }

    @Transactional
    public void withdraw(UUID tournamentId, UserDetailsImpl user) {
        UUID studentId = user.requireStudentId();
        Tournament t = load(tournamentId);
        requireStatus(t, TournamentStatus.UPCOMING, "You can only withdraw before the tournament starts");
        registrations.findByTournamentIdAndStudentId(tournamentId, studentId).ifPresent(registrations::delete);
        notifications.tournamentUpdated(tournamentId);
    }

    // ----- admin ------------------------------------------------------------------------------------

    @Transactional
    public TournamentSummary create(TournamentRequest request) {
        Tournament t = Tournament.builder().status(TournamentStatus.UPCOMING).build();
        apply(t, request);
        return TournamentSummary.from(tournaments.save(t), 0, false);
    }

    @Transactional
    public TournamentSummary update(UUID id, TournamentRequest request) {
        Tournament t = load(id);
        requireStatus(t, TournamentStatus.UPCOMING, "Only upcoming tournaments can be edited");
        apply(t, request);
        notifications.tournamentUpdated(id);
        return TournamentSummary.from(t, registrations.findWithStudents(id).size(), false);
    }

    @Transactional
    public void delete(UUID id) {
        Tournament t = load(id);
        requireStatus(t, TournamentStatus.UPCOMING, "Started tournaments cannot be deleted");
        tournaments.delete(t);
    }

    /** Fixes seeds (by rating), then pairs round 1 and starts its games. */
    @Transactional
    public TournamentDetail start(UUID id, UserDetailsImpl admin) {
        Tournament t = load(id);
        requireStatus(t, TournamentStatus.UPCOMING, "This tournament has already started");
        List<TournamentRegistration> regs = new ArrayList<>(registrations.findWithStudents(id));
        if (regs.size() < 2) {
            throw ApiException.badRequest("NOT_ENOUGH_PLAYERS", "At least two players must be registered");
        }
        regs.sort(Comparator.comparingInt((TournamentRegistration r) -> r.getStudent().getClubRating()).reversed()
                .thenComparing(TournamentRegistration::getRegisteredAt));
        for (int i = 0; i < regs.size(); i++) {
            regs.get(i).setSeed(i + 1);
        }
        if (t.getFormat() == TournamentFormat.ROUND_ROBIN) {
            t.setTotalRounds(RoundRobinScheduler.roundsFor(regs.size()));
        } else if (t.getTotalRounds() >= regs.size()) {
            t.setTotalRounds(Math.max(1, regs.size() - 1)); // more Swiss rounds than this would force rematches
        }
        t.setStatus(TournamentStatus.ONGOING);
        pairNextRound(t, regs, List.of());
        return detail(id, admin);
    }

    @Transactional
    public TournamentDetail nextRound(UUID id, UserDetailsImpl admin) {
        Tournament t = load(id);
        requireStatus(t, TournamentStatus.ONGOING, "This tournament is not running");
        if (pairings.countByTournamentIdAndRoundAndResultIsNull(id, t.getCurrentRound()) > 0) {
            throw ApiException.conflict("ROUND_IN_PROGRESS", "Every game in the current round must finish first");
        }
        if (t.getCurrentRound() >= t.getTotalRounds()) {
            t.setStatus(TournamentStatus.COMPLETED);
            notifications.tournamentUpdated(id);
        } else {
            pairNextRound(t, registrations.findWithStudents(id), pairings.findAllWithPlayers(id));
        }
        return detail(id, admin);
    }

    /** Correct a result by hand (e.g. a forfeit decided over the board). Does not change ratings. */
    @Transactional
    public void setPairingResult(UUID pairingId, PairingResult result) {
        TournamentPairing p = pairings.findById(pairingId).orElseThrow(() -> ApiException.notFound("Pairing"));
        if (p.getGame() != null && p.getGame().getStatus() == GameStatus.ACTIVE) {
            throw ApiException.conflict("GAME_IN_PROGRESS", "Adjudicate the live game instead");
        }
        if (p.isBye() != (result == PairingResult.BYE)) {
            throw ApiException.badRequest("INVALID_RESULT", "Byes and games need matching results");
        }
        p.setResult(result);
        notifications.tournamentUpdated(p.getTournament().getId());
    }

    /** Records a finished live game on its tournament board, in the same transaction as the game ending. */
    @EventListener
    public void onGameFinished(GameFinishedEvent event) {
        pairings.findByGameId(event.gameId()).ifPresent(p -> {
            p.setResult(PairingResult.fromGameResult(event.result()));
            notifications.tournamentUpdated(p.getTournament().getId());
        });
    }

    // ----- internals --------------------------------------------------------------------------------

    private void pairNextRound(Tournament t, List<TournamentRegistration> regs, List<TournamentPairing> history) {
        int round = t.getCurrentRound() + 1;
        Map<UUID, StudentProfile> byId = regs.stream()
                .collect(Collectors.toMap(r -> r.getStudent().getId(), TournamentRegistration::getStudent));

        List<Pairing> boards;
        if (t.getFormat() == TournamentFormat.ROUND_ROBIN) {
            List<UUID> seeded = regs.stream()
                    .sorted(Comparator.comparing(TournamentRegistration::getSeed))
                    .map(r -> r.getStudent().getId()).toList();
            boards = roundRobin.round(seeded, round);
        } else {
            boards = swiss.pair(pairingPlayers(regs, history), round);
        }

        int board = 1;
        for (Pairing pairing : boards) {
            TournamentPairing row = TournamentPairing.builder()
                    .tournament(t)
                    .round(round)
                    .board(board++)
                    .white(byId.get(pairing.white()))
                    .black(pairing.isBye() ? null : byId.get(pairing.black()))
                    .result(pairing.isBye() ? PairingResult.BYE : null)
                    .build();
            if (!pairing.isBye()) {
                row.setGame(gameService.startGame(row.getWhite(), row.getBlack(), t, round));
            }
            pairings.save(row);
        }
        t.setCurrentRound(round);
        notifications.tournamentUpdated(t.getId());
    }

    private List<PairingPlayer> pairingPlayers(List<TournamentRegistration> regs, List<TournamentPairing> history) {
        Map<UUID, Double> points = new HashMap<>();
        Map<UUID, Set<UUID>> opponents = new HashMap<>();
        Map<UUID, Integer> balance = new HashMap<>();
        Map<UUID, PlayerColor> lastColor = new HashMap<>();
        Set<UUID> hadBye = new HashSet<>();
        for (TournamentPairing p : history) {
            UUID w = idOf(p.getWhite());
            UUID b = idOf(p.getBlack());
            if (p.getResult() != null) {
                points.merge(w, p.getResult().whitePoints(), Double::sum);
                if (b != null) {
                    points.merge(b, p.getResult().blackPoints(), Double::sum);
                }
            }
            if (b == null) {
                hadBye.add(w);
                continue;
            }
            opponents.computeIfAbsent(w, k -> new HashSet<>()).add(b);
            opponents.computeIfAbsent(b, k -> new HashSet<>()).add(w);
            balance.merge(w, 1, Integer::sum);
            balance.merge(b, -1, Integer::sum);
            lastColor.put(w, PlayerColor.WHITE); // history is ordered by round, so the last write wins
            lastColor.put(b, PlayerColor.BLACK);
        }
        return regs.stream().map(r -> {
            UUID id = r.getStudent().getId();
            return new PairingPlayer(id, points.getOrDefault(id, 0.0), r.getStudent().getClubRating(),
                    r.getSeed() == null ? Integer.MAX_VALUE : r.getSeed(),
                    opponents.getOrDefault(id, Set.of()), balance.getOrDefault(id, 0), lastColor.get(id),
                    hadBye.contains(id));
        }).toList();
    }

    /** Points, then Buchholz (opponents' points), then rating. */
    static List<TournamentStanding> standings(List<TournamentRegistration> regs, List<TournamentPairing> pairings) {
        Map<UUID, double[]> tally = new HashMap<>(); // points, wins, draws, losses, games
        Map<UUID, List<UUID>> opponents = new HashMap<>();
        for (TournamentRegistration r : regs) {
            tally.put(r.getStudent().getId(), new double[5]);
        }
        for (TournamentPairing p : pairings) {
            if (p.getResult() == null) {
                continue;
            }
            UUID w = idOf(p.getWhite());
            UUID b = idOf(p.getBlack());
            addResult(tally, w, p.getResult().whitePoints(), b != null);
            if (b != null) {
                addResult(tally, b, p.getResult().blackPoints(), true);
                opponents.computeIfAbsent(w, k -> new ArrayList<>()).add(b);
                opponents.computeIfAbsent(b, k -> new ArrayList<>()).add(w);
            }
        }
        record Row(StudentProfile s, double points, double buchholz, double[] t) {
        }
        List<Row> rows = new ArrayList<>();
        for (TournamentRegistration r : regs) {
            UUID id = r.getStudent().getId();
            double[] t = tally.get(id);
            double buchholz = opponents.getOrDefault(id, List.of()).stream()
                    .mapToDouble(o -> tally.containsKey(o) ? tally.get(o)[0] : 0).sum();
            rows.add(new Row(r.getStudent(), t[0], buchholz, t));
        }
        rows.sort(Comparator.comparingDouble(Row::points).reversed()
                .thenComparing(Comparator.comparingDouble(Row::buchholz).reversed())
                .thenComparing(row -> -row.s().getClubRating()));
        List<TournamentStanding> result = new ArrayList<>();
        for (int i = 0; i < rows.size(); i++) {
            Row row = rows.get(i);
            StudentProfile s = row.s();
            result.add(new TournamentStanding(i + 1, s.getId(), s.getUser().getFullName(), s.getBatch(),
                    s.getClubRating(), row.points(), row.buchholz(), (int) row.t()[4], (int) row.t()[1],
                    (int) row.t()[2], (int) row.t()[3]));
        }
        return result;
    }

    private static void addResult(Map<UUID, double[]> tally, UUID player, double points, boolean played) {
        double[] t = tally.computeIfAbsent(player, k -> new double[5]);
        t[0] += points;
        if (!played) {
            return; // a bye scores a point but is not a game
        }
        t[4] += 1;
        if (points == 1.0) {
            t[1] += 1;
        } else if (points == 0.5) {
            t[2] += 1;
        } else {
            t[3] += 1;
        }
    }

    private void apply(Tournament t, TournamentRequest r) {
        t.setName(r.name().trim());
        t.setDescription(r.description());
        t.setFormat(r.format());
        t.setTotalRounds(r.totalRounds());
        t.setBaseTimeSeconds(r.baseTimeSeconds());
        t.setIncrementSeconds(r.incrementSeconds());
        t.setStartsAt(r.startsAt());
        t.setRated(r.rated());
    }

    private Tournament load(UUID id) {
        return tournaments.findById(id).orElseThrow(() -> ApiException.notFound("Tournament"));
    }

    private static void requireStatus(Tournament t, TournamentStatus status, String message) {
        if (t.getStatus() != status) {
            throw ApiException.conflict("WRONG_TOURNAMENT_STATUS", message);
        }
    }

    private static UUID idOf(StudentProfile p) {
        return p == null ? null : p.getId();
    }
}
