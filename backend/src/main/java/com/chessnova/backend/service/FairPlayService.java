package com.chessnova.backend.service;

import com.chessnova.backend.domain.*;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.GamePayloads.*;
import com.chessnova.backend.repository.*;
import com.chessnova.backend.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.*;

/**
 * Fair play for live games. Three layers:
 * <ol>
 *   <li>During the game the browser blocks ChessNova's own analysis tools and reports when the player
 *       leaves the game tab (stored here as events).</li>
 *   <li>Every move's thinking time is stored, so unnaturally even timing stands out.</li>
 *   <li>Admins run an engine comparison in their browser and record a review, flagging the game if needed.</li>
 * </ol>
 * None of this proves cheating on its own; it tells an admin which games deserve a closer look.
 */
@Service
@RequiredArgsConstructor
public class FairPlayService {
    private static final int MAX_EVENTS_PER_PLAYER = 500;

    private final GameRepository games;
    private final GameMoveRepository moves;
    private final FairPlayEventRepository fairPlayEvents;
    private final FairPlayReviewRepository reviews;
    private final UserRepository users;
    private final GameService gameService;

    @Transactional
    public void recordEvent(UUID gameId, FairPlayEventRequest request, UserDetailsImpl user) {
        UUID studentId = user.requireStudentId();
        Game game = games.findDetailedById(gameId).orElseThrow(() -> ApiException.notFound("Game"));
        if (game.colorOf(studentId) == null) {
            throw ApiException.forbidden("You are not playing in this game");
        }
        if (game.getStatus() != GameStatus.ACTIVE
                || fairPlayEvents.countByGameIdAndStudentId(gameId, studentId) >= MAX_EVENTS_PER_PLAYER) {
            return;
        }
        fairPlayEvents.save(FairPlayEvent.builder()
                .game(game)
                .student(game.player(game.colorOf(studentId)))
                .eventType(request.type())
                .durationMs(request.durationMs())
                .build());
    }

    @Transactional(readOnly = true)
    public List<AdminGameRow> listGames(GameStatus status, int limit) {
        List<Game> list = games.findByStatusDetailed(status, PageRequest.of(0, Math.min(Math.max(limit, 1), 200)));
        List<UUID> ids = list.stream().map(Game::getId).toList();
        Map<String, long[]> signals = new HashMap<>(); // gameId:studentId -> [count, awayMs]
        Map<UUID, List<FairPlayReview>> reviewsByGame = new HashMap<>();
        if (!ids.isEmpty()) {
            for (Object[] row : fairPlayEvents.summarize(ids)) {
                signals.put(row[0] + ":" + row[1], new long[]{((Number) row[2]).longValue(), ((Number) row[3]).longValue()});
            }
            for (FairPlayReview r : reviews.findByGameIdIn(ids)) {
                reviewsByGame.computeIfAbsent(r.getGame().getId(), k -> new ArrayList<>()).add(r);
            }
        }
        return list.stream().map(g -> {
            long[] w = signals.getOrDefault(g.getId() + ":" + g.getWhite().getId(), new long[2]);
            long[] b = signals.getOrDefault(g.getId() + ":" + g.getBlack().getId(), new long[2]);
            List<FairPlayReview> rs = reviewsByGame.getOrDefault(g.getId(), List.of());
            return new AdminGameRow(GameSummary.from(g), (int) w[0], w[1], (int) b[0], b[1],
                    !rs.isEmpty(), rs.stream().anyMatch(FairPlayReview::isFlagged));
        }).toList();
    }

    @Transactional(readOnly = true)
    public FairPlayReport report(UUID gameId) {
        Game game = games.findDetailedById(gameId).orElseThrow(() -> ApiException.notFound("Game"));
        List<GameMove> gameMoves = moves.findByGameIdOrderByPlyAsc(gameId);
        List<FairPlayEvent> events = fairPlayEvents.findByGameIdOrderByCreatedAtAsc(gameId);
        return new FairPlayReport(
                gameService.toState(game),
                gameMoves.stream().map(m -> new MoveTiming(m.getPly(), m.getUci(), m.getSan(), m.getTimeSpentMs(),
                        m.getClockAfterMs())).toList(),
                playerSummary(game, PlayerColor.WHITE, gameMoves, events),
                playerSummary(game, PlayerColor.BLACK, gameMoves, events),
                events.stream().map(e -> new FairPlayEventResponse(e.getStudent().getId(), e.getEventType(),
                        e.getDurationMs(), e.getCreatedAt())).toList());
    }

    @Transactional
    public ReviewResponse saveReview(UUID gameId, FairPlayReviewRequest request, UserDetailsImpl admin) {
        Game game = games.findDetailedById(gameId).orElseThrow(() -> ApiException.notFound("Game"));
        PlayerColor color = game.colorOf(request.studentId());
        if (color == null) {
            throw ApiException.badRequest("NOT_A_PLAYER", "That student did not play in this game");
        }
        FairPlayReview review = reviews.findByGameIdAndStudentId(gameId, request.studentId())
                .orElseGet(() -> FairPlayReview.builder().game(game).student(game.player(color)).build());
        review.setEngineMatchPct(request.engineMatchPct());
        review.setAvgCentipawnLoss(request.avgCentipawnLoss());
        review.setAnalyzedMoves(request.analyzedMoves());
        review.setFlagged(request.flagged());
        review.setNotes(request.notes());
        review.setReviewedBy(users.getReferenceById(admin.getUserId()));
        return ReviewResponse.from(reviews.save(review));
    }

    private PlayerFairPlay playerSummary(Game game, PlayerColor color, List<GameMove> gameMoves,
                                         List<FairPlayEvent> events) {
        StudentProfile player = game.player(color);
        int parity = color == PlayerColor.WHITE ? 1 : 0;
        long[] times = gameMoves.stream().filter(m -> m.getPly() % 2 == parity)
                .mapToLong(GameMove::getTimeSpentMs).toArray();
        long avg = times.length == 0 ? 0 : Math.round(Arrays.stream(times).average().orElse(0));
        double variance = times.length == 0 ? 0
                : Arrays.stream(times).mapToDouble(t -> Math.pow(t - avg, 2)).average().orElse(0);
        List<FairPlayEvent> mine = events.stream().filter(e -> e.getStudent().getId().equals(player.getId())).toList();
        List<FairPlayEvent> focus = mine.stream().filter(e -> e.getEventType() == FairPlayEventType.FOCUS_LOST).toList();
        long away = focus.stream().mapToLong(e -> e.getDurationMs() == null ? 0 : e.getDurationMs()).sum();
        int secondTabs = (int) mine.stream().filter(e -> e.getEventType() == FairPlayEventType.SECOND_TAB).count();
        FairPlayReview review = reviews.findByGameIdAndStudentId(game.getId(), player.getId()).orElse(null);
        return new PlayerFairPlay(player.getId(), player.getUser().getFullName(), focus.size(), away, secondTabs,
                times.length, avg, Math.round(Math.sqrt(variance)), ReviewResponse.from(review));
    }
}
