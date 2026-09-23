package com.chessnova.backend.service.chess;

import com.chessnova.backend.domain.GameResult;
import com.chessnova.backend.domain.PlayerColor;
import com.chessnova.backend.domain.Termination;
import io.github.wolfraam.chessgame.ChessGame;
import io.github.wolfraam.chessgame.board.Piece;
import io.github.wolfraam.chessgame.board.PieceType;
import io.github.wolfraam.chessgame.board.Side;
import io.github.wolfraam.chessgame.board.Square;
import io.github.wolfraam.chessgame.move.IllegalMoveException;
import io.github.wolfraam.chessgame.move.Move;
import io.github.wolfraam.chessgame.notation.NotationType;
import io.github.wolfraam.chessgame.result.ChessGameResult;

import java.util.List;

/** Thin wrapper around the chess library so the rest of the code speaks in UCI strings and our own enums. */
public final class ChessRules {
    public static final String START_FEN = ChessGame.STANDARD_INITIAL_FEN;

    private ChessRules() {
    }

    /** Rebuilds a game from its starting position and moves; replaying keeps repetition detection accurate. */
    public static ChessGame replay(String initialFen, List<String> uciMoves) {
        ChessGame game = new ChessGame(initialFen);
        for (String uci : uciMoves) {
            game.playMove(NotationType.UCI, uci);
        }
        return game;
    }

    /** The move if it is legal in the current position, otherwise null. */
    public static Move legalMove(ChessGame game, String uci) {
        try {
            Move move = game.getMove(NotationType.UCI, uci);
            return move != null && game.isLegalMove(move) ? move : null;
        } catch (IllegalMoveException | IllegalArgumentException e) {
            return null;
        }
    }

    public static boolean isValidFen(String fen) {
        try {
            new ChessGame(fen).getLegalMoves();
            return true;
        } catch (RuntimeException e) {
            return false;
        }
    }

    public static PlayerColor sideToMove(ChessGame game) {
        return game.getSideToMove() == Side.WHITE ? PlayerColor.WHITE : PlayerColor.BLACK;
    }

    public static PlayerColor sideToMove(String fen) {
        return fen.split(" ")[1].equals("w") ? PlayerColor.WHITE : PlayerColor.BLACK;
    }

    /** How the game ended on the board, or null if it is still going. */
    public static Outcome outcome(ChessGame game) {
        ChessGameResult result = game.getGameResult();
        if (result == null) {
            return null;
        }
        return switch (result.chessGameResultType) {
            case WHITE_WINS -> new Outcome(GameResult.WHITE_WIN, Termination.CHECKMATE);
            case BLACK_WINS -> new Outcome(GameResult.BLACK_WIN, Termination.CHECKMATE);
            case DRAW -> new Outcome(GameResult.DRAW, switch (result.drawType) {
                case STALE_MATE -> Termination.STALEMATE;
                case THREEFOLD_REPETITION -> Termination.THREEFOLD_REPETITION;
                case FIFTY_MOVE_RULE -> Termination.FIFTY_MOVE_RULE;
                case INSUFFICIENT_MATERIAL -> Termination.INSUFFICIENT_MATERIAL;
            });
        };
    }

    /**
     * Whether this side could ever deliver checkmate with the material it has. Used when the opponent's flag
     * falls: a lone king (or king and one minor piece) cannot win on time, so the game is drawn instead.
     */
    public static boolean hasMatingMaterial(ChessGame game, PlayerColor color) {
        Side side = color == PlayerColor.WHITE ? Side.WHITE : Side.BLACK;
        int minors = 0;
        for (Square square : game.getOccupiedSquares()) {
            Piece piece = game.getPiece(square);
            if (piece == null || piece.side != side) {
                continue;
            }
            if (piece.pieceType == PieceType.PAWN || piece.pieceType == PieceType.ROOK
                    || piece.pieceType == PieceType.QUEEN) {
                return true;
            }
            if (piece.pieceType == PieceType.KNIGHT || piece.pieceType == PieceType.BISHOP) {
                minors++;
            }
        }
        return minors >= 2;
    }

    /**
     * Checks a student's puzzle answer. {@code playedMoves} are only the student's moves; the solution
     * alternates student move, reply, student move... A different final move is accepted if it also mates.
     */
    public static boolean isPuzzleSolved(String fen, List<String> solution, List<String> playedMoves) {
        int expectedCount = (solution.size() + 1) / 2;
        if (playedMoves.size() != expectedCount) {
            return false;
        }
        for (int i = 0; i < playedMoves.size(); i++) {
            String expected = solution.get(2 * i);
            String played = playedMoves.get(i);
            if (played.equals(expected)) {
                continue;
            }
            boolean lastMove = i == playedMoves.size() - 1;
            return lastMove && isAlternativeMate(fen, solution.subList(0, 2 * i), played);
        }
        return true;
    }

    private static boolean isAlternativeMate(String fen, List<String> movesBefore, String candidate) {
        try {
            ChessGame game = replay(fen, movesBefore);
            Move move = legalMove(game, candidate);
            if (move == null) {
                return false;
            }
            game.playMove(move);
            Outcome outcome = outcome(game);
            return outcome != null && outcome.termination() == Termination.CHECKMATE;
        } catch (IllegalMoveException e) {
            return false;
        }
    }

    public record Outcome(GameResult result, Termination termination) {
    }
}
