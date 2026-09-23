package com.chessnova.backend.payload;

import com.chessnova.backend.domain.TrainingArea;
import com.fasterxml.jackson.databind.JsonNode;

import java.time.Instant;
import java.time.LocalDate;
import java.util.List;

public final class DashboardPayloads {
    private DashboardPayloads() {
    }

    public record DayCount(LocalDate date, int count) {
    }

    public record PuzzleStats(long attempted, long solved, int accuracyPct, int rating, int solvedToday,
                              int streakDays, List<DayCount> calendar) {
    }

    public record AssignmentSummary(int totalItems, int completedItems, int overdueAssignments,
                                    List<AssignmentPayloads.AssignmentResponse> upcoming) {
    }

    public record RatingPoint(Instant at, int rating) {
    }

    public record DashboardResponse(
            AdminPayloads.StudentResponse profile,
            AssignmentSummary assignments,
            PuzzleStats puzzles,
            ClassPayloads.ClassSessionResponse nextClass,
            GamePayloads.GameSummary activeGame,
            List<RatingPoint> ratingHistory,
            List<AdminPayloads.CoachNoteResponse> coachNotes) {
    }

    public record TrainingProgressResponse(TrainingArea area, JsonNode data, Instant updatedAt) {
    }
}
