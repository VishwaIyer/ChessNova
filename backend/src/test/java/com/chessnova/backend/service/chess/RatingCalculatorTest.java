package com.chessnova.backend.service.chess;

import org.junit.jupiter.api.Test;

import static org.assertj.core.api.Assertions.assertThat;

class RatingCalculatorTest {

    @Test
    void equalPlayersGainHalfOfKForAWin() {
        assertThat(RatingCalculator.newRating(1500, 1500, 1.0, 40)).isEqualTo(1520);
        assertThat(RatingCalculator.newRating(1500, 1500, 0.0, 40)).isEqualTo(1480);
        assertThat(RatingCalculator.newRating(1500, 1500, 0.5, 40)).isEqualTo(1500);
    }

    @Test
    void beatingAStrongerPlayerGainsMore() {
        int upset = RatingCalculator.newRating(1400, 1800, 1.0, 20) - 1400;
        int expected = RatingCalculator.newRating(1800, 1400, 1.0, 20) - 1800;
        assertThat(upset).isGreaterThan(expected);
    }

    @Test
    void kFactorFollowsExperienceAndStrength() {
        assertThat(RatingCalculator.gameKFactor(5, 1500)).isEqualTo(40);
        assertThat(RatingCalculator.gameKFactor(50, 1500)).isEqualTo(20);
        assertThat(RatingCalculator.gameKFactor(50, 2450)).isEqualTo(10);
    }

    @Test
    void ratingsStayWithinBounds() {
        assertThat(RatingCalculator.newRating(RatingCalculator.MIN_RATING, 3000, 0.0, 40))
                .isEqualTo(RatingCalculator.MIN_RATING);
    }
}
