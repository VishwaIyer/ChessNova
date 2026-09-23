package com.chessnova.backend.service.chess;

import com.chessnova.backend.domain.GameResult;
import com.chessnova.backend.domain.PlayerColor;
import com.chessnova.backend.domain.Termination;
import io.github.wolfraam.chessgame.ChessGame;
import io.github.wolfraam.chessgame.notation.NotationType;
import org.junit.jupiter.api.Test;

import java.util.List;

import static org.assertj.core.api.Assertions.assertThat;
import static org.assertj.core.api.Assertions.assertThatThrownBy;

class ChessRulesTest {

    @Test
    void foolsMateIsCheckmateForBlack() {
        ChessGame game = ChessRules.replay(ChessRules.START_FEN, List.of("f2f3", "e7e5", "g2g4", "d8h4"));
        ChessRules.Outcome outcome = ChessRules.outcome(game);
        assertThat(outcome).isNotNull();
        assertThat(outcome.result()).isEqualTo(GameResult.BLACK_WIN);
        assertThat(outcome.termination()).isEqualTo(Termination.CHECKMATE);
    }

    @Test
    void ongoingGameHasNoOutcome() {
        assertThat(ChessRules.outcome(ChessRules.replay(ChessRules.START_FEN, List.of("e2e4")))).isNull();
    }

    @Test
    void stalemateIsADraw() {
        // Black king a8, white queen b6, white king c6... black to move with no legal moves.
        ChessGame game = new ChessGame("k7/8/1QK5/8/8/8/8/8 b - - 0 1");
        ChessRules.Outcome outcome = ChessRules.outcome(game);
        assertThat(outcome.result()).isEqualTo(GameResult.DRAW);
        assertThat(outcome.termination()).isEqualTo(Termination.STALEMATE);
    }

    @Test
    void illegalMovesAreRejected() {
        ChessGame game = new ChessGame();
        assertThat(ChessRules.legalMove(game, "e2e5")).isNull();
        assertThat(ChessRules.legalMove(game, "e7e5")).isNull(); // black piece, white to move
        assertThat(ChessRules.legalMove(game, "e2e4")).isNotNull();
    }

    @Test
    void replayRejectsIllegalSequences() {
        assertThatThrownBy(() -> ChessRules.replay(ChessRules.START_FEN, List.of("e2e4", "e2e4")))
                .isInstanceOf(RuntimeException.class);
    }

    @Test
    void sanIsProducedForMoves() {
        ChessGame game = ChessRules.replay(ChessRules.START_FEN, List.of("e2e4", "e7e5", "g1f3"));
        assertThat(game.getNotationList(NotationType.SAN)).containsExactly("e4", "e5", "Nf3");
    }

    @Test
    void matingMaterial() {
        assertThat(ChessRules.hasMatingMaterial(new ChessGame("8/8/8/4k3/8/8/8/4K2B w - - 0 1"), PlayerColor.WHITE)).isFalse();
        assertThat(ChessRules.hasMatingMaterial(new ChessGame("8/8/8/4k3/8/8/8/4K1BB w - - 0 1"), PlayerColor.WHITE)).isTrue();
        assertThat(ChessRules.hasMatingMaterial(new ChessGame("8/8/8/4k3/8/8/4P3/4K3 w - - 0 1"), PlayerColor.WHITE)).isTrue();
        assertThat(ChessRules.hasMatingMaterial(new ChessGame("8/8/8/4k3/8/8/4P3/4K3 w - - 0 1"), PlayerColor.BLACK)).isFalse();
    }

    @Test
    void puzzleAnswersAreCheckedAgainstTheSolution() {
        // After 1.e4 e5 2.Bc4 Nc6 3.Qf3 Nd4?? white mates with Qxf7.
        String fen = "r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4";
        assertThat(ChessRules.isPuzzleSolved(fen, List.of("f3f7"), List.of("f3f7"))).isTrue();
        assertThat(ChessRules.isPuzzleSolved(fen, List.of("f3f7"), List.of("c4f7"))).isFalse();
        assertThat(ChessRules.isPuzzleSolved(fen, List.of("f3f7"), List.of())).isFalse();
    }

    @Test
    void anAlternativeMateOnTheLastMoveIsAccepted() {
        // Back-rank: both Rd8# and Re8# mate; the stored solution only has Rd8#.
        String fen = "6k1/5ppp/8/8/8/8/5PPP/3RR1K1 w - - 0 1";
        assertThat(ChessRules.isPuzzleSolved(fen, List.of("d1d8"), List.of("e1e8"))).isTrue();
        assertThat(ChessRules.isPuzzleSolved(fen, List.of("d1d8"), List.of("e1e7"))).isFalse();
    }

    @Test
    void multiMoveSolutionsCompareOnlyTheStudentsMoves() {
        // Solution alternates student, reply, student: the student submits moves 1 and 3.
        List<String> solution = List.of("e2e4", "e7e5", "g1f3");
        assertThat(ChessRules.isPuzzleSolved(ChessRules.START_FEN, solution, List.of("e2e4", "g1f3"))).isTrue();
        assertThat(ChessRules.isPuzzleSolved(ChessRules.START_FEN, solution, List.of("e2e4", "b1c3"))).isFalse();
        assertThat(ChessRules.isPuzzleSolved(ChessRules.START_FEN, solution, List.of("e2e4"))).isFalse();
    }
}
