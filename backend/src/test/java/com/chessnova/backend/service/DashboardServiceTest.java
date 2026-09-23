package com.chessnova.backend.service;

import com.chessnova.backend.domain.*;
import com.chessnova.backend.payload.AssignmentPayloads.AssignmentResponse;
import com.chessnova.backend.payload.DashboardPayloads.DashboardResponse;
import com.chessnova.backend.payload.DashboardPayloads.PuzzleStats;
import com.chessnova.backend.repository.RatingHistoryRepository;
import com.chessnova.backend.repository.StudentProfileRepository;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class DashboardServiceTest {
    @Mock StudentProfileRepository students;
    @Mock AssignmentService assignments;
    @Mock PuzzleService puzzles;
    @Mock ClassService classes;
    @Mock GameService games;
    @Mock AccountService accounts;
    @Mock RatingHistoryRepository ratingHistory;

    @InjectMocks DashboardService service;

    @Test
    void summarisesAssignmentsAcrossAllOfTheStudentsWork() {
        User user = User.builder().id(UUID.randomUUID()).email("s@test.local").fullName("Student").role(Role.STUDENT)
                .passwordHash("x").build();
        StudentProfile profile = StudentProfile.builder().id(UUID.randomUUID()).user(user)
                .batch(Batch.ROAD_TO_TITLED).build();
        when(students.findWithUserById(profile.getId())).thenReturn(Optional.of(profile));
        when(assignments.forStudent(profile.getId(), Batch.ROAD_TO_TITLED)).thenReturn(List.of(
                assignment(3, 3, false), assignment(1, 4, true), assignment(0, 2, false)));
        when(puzzles.stats(profile)).thenReturn(new PuzzleStats(0, 0, 0, 1200, 0, 0, List.of()));
        when(ratingHistory.findByStudentIdOrderByRecordedAtAsc(profile.getId())).thenReturn(List.of());
        when(accounts.notesFor(profile.getId(), 5)).thenReturn(List.of());

        DashboardResponse dashboard = service.forStudent(profile.getId());

        assertThat(dashboard.assignments().totalItems()).isEqualTo(9);
        assertThat(dashboard.assignments().completedItems()).isEqualTo(4);
        assertThat(dashboard.assignments().overdueAssignments()).isEqualTo(1);
        assertThat(dashboard.assignments().upcoming()).hasSize(2); // the finished one is left out
        assertThat(dashboard.profile().batchName()).isEqualTo("Road to Titled Player");
    }

    private static AssignmentResponse assignment(int done, int total, boolean overdue) {
        return new AssignmentResponse(UUID.randomUUID(), "A", null, Batch.ROAD_TO_TITLED, "Road to Titled Player",
                null, null, null, Instant.now(), List.of(), done, total, overdue);
    }
}
