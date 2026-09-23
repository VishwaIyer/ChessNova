package com.chessnova.backend.domain;

public enum PairingResult {
    WHITE_WIN(1.0, 0.0),
    BLACK_WIN(0.0, 1.0),
    DRAW(0.5, 0.5),
    /** The white slot holds the player who received the bye; there is no black player. */
    BYE(1.0, 0.0);

    private final double whitePoints;
    private final double blackPoints;

    PairingResult(double whitePoints, double blackPoints) {
        this.whitePoints = whitePoints;
        this.blackPoints = blackPoints;
    }

    public double whitePoints() {
        return whitePoints;
    }

    public double blackPoints() {
        return blackPoints;
    }

    public static PairingResult fromGameResult(GameResult result) {
        return switch (result) {
            case WHITE_WIN -> WHITE_WIN;
            case BLACK_WIN -> BLACK_WIN;
            case DRAW -> DRAW;
        };
    }
}
