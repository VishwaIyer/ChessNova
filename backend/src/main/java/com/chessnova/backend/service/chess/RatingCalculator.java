package com.chessnova.backend.service.chess;

/** Elo ratings (the system FIDE uses), for live games and puzzles. */
public final class RatingCalculator {
    public static final int MIN_RATING = 100;
    public static final int MAX_RATING = 3300;
    static final int PUZZLE_K = 20;

    private RatingCalculator() {
    }

    /** Probability-like expected score (0..1) of a player against an opponent. */
    public static double expectedScore(int rating, int opponentRating) {
        return 1.0 / (1.0 + Math.pow(10, (opponentRating - rating) / 400.0));
    }

    /** New rating after scoring {@code score} (1 win, 0.5 draw, 0 loss) against the opponent. */
    public static int newRating(int rating, int opponentRating, double score, int kFactor) {
        long updated = Math.round(rating + kFactor * (score - expectedScore(rating, opponentRating)));
        return (int) Math.max(MIN_RATING, Math.min(MAX_RATING, updated));
    }

    /** FIDE-style K: new players move quickly, strong players slowly. */
    public static int gameKFactor(int gamesPlayed, int rating) {
        if (gamesPlayed < 30) {
            return 40;
        }
        return rating >= 2400 ? 10 : 20;
    }

    public static int puzzleRating(int rating, int puzzleRating, boolean solved) {
        return newRating(rating, puzzleRating, solved ? 1.0 : 0.0, PUZZLE_K);
    }
}
