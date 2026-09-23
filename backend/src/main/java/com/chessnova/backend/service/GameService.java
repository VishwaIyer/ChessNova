package com.chessnova.backend.service;

import com.chessnova.backend.domain.*;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.GamePayloads.GamePlayer;
import com.chessnova.backend.payload.GamePayloads.GameState;
import com.chessnova.backend.payload.GamePayloads.GameSummary;
import com.chessnova.backend.payload.GamePayloads.MoveRequest;
import com.chessnova.backend.repository.GameMoveRepository;
import com.chessnova.backend.repository.GameRepository;
import com.chessnova.backend.repository.RatingHistoryRepository;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.chess.ChessRules;
import com.chessnova.backend.service.chess.RatingCalculator;
import io.github.wolfraam.chessgame.ChessGame;
import io.github.wolfraam.chessgame.move.Move;
import io.github.wolfraam.chessgame.notation.NotationType;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.context.ApplicationEventPublisher;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.List;
import java.util.UUID;

/**
 * Live games. The server owns the position and both clocks:
 * <ul>
 *   <li>A clock runs from the moment a turn starts; when the player moves, the elapsed time is deducted and
 *       the increment added (FIDE "Fischer" increment).</li>
 *   <li>A move that arrives after the player's time ran out loses on time instead of being played.</li>
 *   <li>{@link ClockSweeper} ends games whose side to move never moves.</li>
 *   <li>Every change is pushed to both players over WebSocket.</li>
 * </ul>
 */
@Slf4j
@Service
@RequiredArgsConstructor
public class GameService {
    private final GameRepository games;
    private final GameMoveRepository gameMoves;
    private final RatingHistoryRepository ratingHistory;
    private final NotificationService notifications;
    private final ApplicationEventPublisher events;
    private final Clock clock;

    /** Creates a game whose clocks start immediately (white to move), as in a tournament round. */
    @Transactional
    public Game startGame(StudentProfile white, StudentProfile black, Tournament tournament, int round) {
        Instant now = clock.instant();
        long base = tournament.getBaseTimeSeconds() * 1000L;
        Game game = Game.builder()
                .white(white)
                .black(black)
                .tournament(tournament)
                .round(round)
                .status(GameStatus.ACTIVE)
                .initialFen(ChessRules.START_FEN)
                .currentFen(ChessRules.START_FEN)
                .baseTimeMs(base)
                .incrementMs(tournament.getIncrementSeconds() * 1000L)
                .whiteTimeMs(base)
                .blackTimeMs(base)
                .turn(PlayerColor.WHITE)
                .turnStartedAt(now)
                .turnDeadline(now.plusMillis(base))
                .rated(tournament.isRated())
                .startedAt(now)
                .build();
        game = games.save(game);
        notifications.gameStartedFor(white.getUser().getId(), game.getId());
        notifications.gameStartedFor(black.getUser().getId(), game.getId());
        return game;
    }

    @Transactional(readOnly = true)
    public GameState getState(UUID gameId, UserDetailsImpl user) {
        Game game = load(gameId);
        requireViewer(game, user);
        return toState(game);
    }

    @Transactional(readOnly = true)
    public GameSummary activeGameFor(UUID studentId) {
        return games.findForStudent(studentId, GameStatus.ACTIVE, PageRequest.of(0, 1)).stream()
                .findFirst().map(GameSummary::from).orElse(null);
    }

    @Transactional(readOnly = true)
    public List<GameSummary> recentGamesFor(UUID studentId, int limit) {
        return games.findForStudent(studentId, GameStatus.FINISHED, PageRequest.of(0, limit)).stream()
                .map(GameSummary::from).toList();
    }

    @Transactional
    public GameState move(UUID gameId, UserDetailsImpl user, MoveRequest request) {
        Game game = load(gameId);
        PlayerColor color = requirePlayer(game, user);
        requireActive(game);
        Instant now = clock.instant();
        if (flagIfExpired(game, now)) {
            return finishAndPublish(game);
        }
        if (game.getTurn() != color) {
            throw ApiException.conflict("NOT_YOUR_TURN", "It is not your turn");
        }
        List<String> moves = game.moveList();
        if (request.ply() != null && request.ply() != moves.size()) {
            throw ApiException.conflict("OUT_OF_SYNC", "The game has moved on; reload the position");
        }

        ChessGame chess = ChessRules.replay(game.getInitialFen(), moves);
        Move move = ChessRules.legalMove(chess, request.uci());
        if (move == null) {
            throw ApiException.badRequest("ILLEGAL_MOVE", "That move is not legal");
        }
        String san = chess.getNotation(NotationType.SAN, move);
        chess.playMove(move);

        long spent = Duration.between(game.getTurnStartedAt(), now).toMillis();
        long remaining = game.timeLeft(color) - spent + game.getIncrementMs();
        game.setTimeLeft(color, remaining);
        game.setMoves(moves.isEmpty() ? request.uci() : game.getMoves() + " " + request.uci());
        game.setCurrentFen(chess.getFen());
        if (game.getDrawOfferBy() == color.opposite()) {
            game.setDrawOfferBy(null); // moving instead of accepting declines the offer
        }
        gameMoves.save(GameMove.builder()
                .game(game)
                .ply(moves.size() + 1)
                .uci(request.uci())
                .san(san)
                .timeSpentMs(spent)
                .clockAfterMs(remaining)
                .build());

        ChessRules.Outcome outcome = ChessRules.outcome(chess);
        if (outcome != null) {
            finish(game, outcome.result(), outcome.termination(), now);
        } else {
            PlayerColor next = color.opposite();
            game.setTurn(next);
            game.setTurnStartedAt(now);
            game.setTurnDeadline(now.plusMillis(game.timeLeft(next)));
        }
        return finishAndPublish(game);
    }

    @Transactional
    public GameState resign(UUID gameId, UserDetailsImpl user) {
        Game game = load(gameId);
        PlayerColor color = requirePlayer(game, user);
        requireActive(game);
        Instant now = clock.instant();
        if (!flagIfExpired(game, now)) {
            chargeRunningClock(game, now);
            finish(game, GameResult.winFor(color.opposite()), Termination.RESIGNATION, now);
        }
        return finishAndPublish(game);
    }

    /** Offers a draw, or accepts one if the opponent has already offered. */
    @Transactional
    public GameState offerDraw(UUID gameId, UserDetailsImpl user) {
        Game game = load(gameId);
        PlayerColor color = requirePlayer(game, user);
        requireActive(game);
        Instant now = clock.instant();
        if (!flagIfExpired(game, now)) {
            if (game.getDrawOfferBy() == color.opposite()) {
                chargeRunningClock(game, now);
                finish(game, GameResult.DRAW, Termination.AGREEMENT, now);
            } else {
                game.setDrawOfferBy(color);
            }
        }
        return finishAndPublish(game);
    }

    @Transactional
    public GameState declineDraw(UUID gameId, UserDetailsImpl user) {
        Game game = load(gameId);
        PlayerColor color = requirePlayer(game, user);
        requireActive(game);
        if (game.getDrawOfferBy() == color.opposite()) {
            game.setDrawOfferBy(null);
        }
        return finishAndPublish(game);
    }

    /** Called by the clock sweeper; returns true if the game ended. */
    @Transactional
    public boolean flagIfDue(UUID gameId) {
        Game game = load(gameId);
        if (game.getStatus() != GameStatus.ACTIVE) {
            return false;
        }
        if (flagIfExpired(game, clock.instant())) {
            finishAndPublish(game);
            return true;
        }
        return false;
    }

    /** Admin decision for a game that cannot finish normally (e.g. a technical problem). */
    @Transactional
    public GameState adjudicate(UUID gameId, GameResult result) {
        Game game = load(gameId);
        requireActive(game);
        Instant now = clock.instant();
        chargeRunningClock(game, now);
        finish(game, result, Termination.ADMIN_DECISION, now);
        return finishAndPublish(game);
    }

    // ---------------------------------------------------------------------------------------------

    /** If the side to move has run out of time, ends the game on time and returns true. */
    private boolean flagIfExpired(Game game, Instant now) {
        PlayerColor mover = game.getTurn();
        long left = game.timeLeft(mover) - Duration.between(game.getTurnStartedAt(), now).toMillis();
        if (left > 0) {
            return false;
        }
        game.setTimeLeft(mover, 0);
        List<String> moves = game.moveList();
        boolean neverMoved = mover == PlayerColor.WHITE ? moves.isEmpty() : moves.size() < 2;
        ChessGame chess = ChessRules.replay(game.getInitialFen(), moves);
        if (neverMoved) {
            finish(game, GameResult.winFor(mover.opposite()), Termination.NO_SHOW, now);
        } else if (!ChessRules.hasMatingMaterial(chess, mover.opposite())) {
            finish(game, GameResult.DRAW, Termination.TIMEOUT_VS_INSUFFICIENT_MATERIAL, now);
        } else {
            finish(game, GameResult.winFor(mover.opposite()), Termination.TIMEOUT, now);
        }
        return true;
    }

    private void chargeRunningClock(Game game, Instant now) {
        PlayerColor mover = game.getTurn();
        long left = game.timeLeft(mover) - Duration.between(game.getTurnStartedAt(), now).toMillis();
        game.setTimeLeft(mover, Math.max(0, left));
    }

    private void finish(Game game, GameResult result, Termination termination, Instant now) {
        game.setStatus(GameStatus.FINISHED);
        game.setResult(result);
        game.setTermination(termination);
        game.setEndedAt(now);
        game.setTurnDeadline(null);
        game.setDrawOfferBy(null);
        if (game.isRated()) {
            applyRatings(game, result);
        }
        events.publishEvent(new GameFinishedEvent(game.getId(), result));
    }

    private void applyRatings(Game game, GameResult result) {
        StudentProfile white = game.getWhite();
        StudentProfile black = game.getBlack();
        int whiteBefore = white.getClubRating();
        int blackBefore = black.getClubRating();
        double whiteScore = result.whiteScore();
        white.setClubRating(RatingCalculator.newRating(whiteBefore, blackBefore, whiteScore,
                RatingCalculator.gameKFactor(white.getGamesPlayed(), whiteBefore)));
        black.setClubRating(RatingCalculator.newRating(blackBefore, whiteBefore, 1 - whiteScore,
                RatingCalculator.gameKFactor(black.getGamesPlayed(), blackBefore)));
        recordResult(white, whiteScore);
        recordResult(black, 1 - whiteScore);
        ratingHistory.save(RatingHistory.builder().student(white).rating(white.getClubRating()).game(game).build());
        ratingHistory.save(RatingHistory.builder().student(black).rating(black.getClubRating()).game(game).build());
    }

    private static void recordResult(StudentProfile p, double score) {
        p.setGamesPlayed(p.getGamesPlayed() + 1);
        if (score == 1.0) {
            p.setWins(p.getWins() + 1);
        } else if (score == 0.0) {
            p.setLosses(p.getLosses() + 1);
        } else {
            p.setDraws(p.getDraws() + 1);
        }
    }

    private GameState finishAndPublish(Game game) {
        Game saved = games.saveAndFlush(game);
        GameState state = toState(saved);
        notifications.gameUpdated(state);
        return state;
    }

    private Game load(UUID gameId) {
        return games.findDetailedById(gameId).orElseThrow(() -> ApiException.notFound("Game"));
    }

    private static PlayerColor requirePlayer(Game game, UserDetailsImpl user) {
        PlayerColor color = game.colorOf(user.getStudentId());
        if (color == null) {
            throw ApiException.forbidden("You are not playing in this game");
        }
        return color;
    }

    /** Players and admins can watch a game; other students cannot (it would make outside help easy). */
    private static void requireViewer(Game game, UserDetailsImpl user) {
        if (!user.isAdmin() && game.colorOf(user.getStudentId()) == null) {
            throw ApiException.forbidden("You are not playing in this game");
        }
    }

    private static void requireActive(Game game) {
        if (game.getStatus() != GameStatus.ACTIVE) {
            throw new ApiException(HttpStatus.CONFLICT, "GAME_OVER", "This game has already finished");
        }
    }

    GameState toState(Game g) {
        List<String> moves = g.moveList();
        List<String> san = ChessRules.replay(g.getInitialFen(), moves).getNotationList(NotationType.SAN);
        Tournament t = g.getTournament();
        return new GameState(g.getId(), t == null ? null : t.getId(), t == null ? null : t.getName(), g.getRound(),
                GamePlayer.from(g.getWhite()), GamePlayer.from(g.getBlack()), g.getStatus(), g.getResult(),
                g.getTermination(), g.getInitialFen(), g.getCurrentFen(), moves, san, g.getWhiteTimeMs(),
                g.getBlackTimeMs(), g.getTurn(), g.getTurnStartedAt(), clock.instant(), g.getDrawOfferBy(),
                g.getBaseTimeMs(), g.getIncrementMs(), g.isRated(), g.getStartedAt(), g.getEndedAt());
    }
}
