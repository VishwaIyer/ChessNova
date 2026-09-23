package com.chessnova.backend.domain;

public enum GameResult {
    WHITE_WIN,
    BLACK_WIN,
    DRAW;

    public static GameResult winFor(PlayerColor color) {
        return color == PlayerColor.WHITE ? WHITE_WIN : BLACK_WIN;
    }

    /** Score from white's point of view: 1, 0.5 or 0. */
    public double whiteScore() {
        return switch (this) {
            case WHITE_WIN -> 1.0;
            case BLACK_WIN -> 0.0;
            case DRAW -> 0.5;
        };
    }
}
