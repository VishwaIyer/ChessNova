package com.chessnova.backend.service;

import com.chessnova.backend.domain.*;
import com.chessnova.backend.payload.PuzzlePayloads.PuzzleAttemptRequest;
import com.chessnova.backend.payload.PuzzlePayloads.PuzzleAttemptResponse;
import com.chessnova.backend.repository.PuzzleAttemptRepository;
import com.chessnova.backend.repository.PuzzleRepository;
import com.chessnova.backend.repository.StudentProfileRepository;
import com.chessnova.backend.security.UserDetailsImpl;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.time.Clock;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

import static org.assertj.core.api.Assertions.assertThat;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class PuzzleServiceTest {
    private static final String MATE_IN_ONE = "r1bqkbnr/pppp1ppp/8/4p3/2BnP3/5Q2/PPPP1PPP/RNB1K1NR w KQkq - 4 4";

    @Mock PuzzleRepository puzzles;
    @Mock PuzzleAttemptRepository attempts;
    @Mock StudentProfileRepository students;
    @Mock AssignmentService assignments;
    @Mock Clock clock;

    @InjectMocks PuzzleService service;

    private Puzzle puzzle;
    private StudentProfile student;
    private UserDetailsImpl user;

    @BeforeEach
    void setUp() {
        puzzle = Puzzle.builder().id(UUID.randomUUID()).fen(MATE_IN_ONE).solution("f3f7").rating(1200).themes("mateIn1").build();
        User account = User.builder().id(UUID.randomUUID()).email("s@test.local").fullName("Student").role(Role.STUDENT)
                .passwordHash("x").mustChangePassword(false).build();
        student = StudentProfile.builder().id(UUID.randomUUID()).user(account).batch(Batch.ROAD_TO_FIDE_RATED)
                .puzzleRating(1200).build();
        user = UserDetailsImpl.of(account, student);
        when(puzzles.findById(puzzle.getId())).thenReturn(Optional.of(puzzle));
        when(students.findById(student.getId())).thenReturn(Optional.of(student));
    }

    @Test
    void solvingRaisesTheRating() {
        PuzzleAttemptResponse r = service.attempt(puzzle.getId(), new PuzzleAttemptRequest(List.of("f3f7"), 5000, null), user);
        assertThat(r.solved()).isTrue();
        assertThat(r.ratingAfter()).isGreaterThan(r.ratingBefore());
        assertThat(student.getPuzzleRating()).isEqualTo(r.ratingAfter());
        verify(attempts).save(any(PuzzleAttempt.class));
    }

    @Test
    void failingLowersTheRating() {
        PuzzleAttemptResponse r = service.attempt(puzzle.getId(), new PuzzleAttemptRequest(List.of("c4f7"), 5000, null), user);
        assertThat(r.solved()).isFalse();
        assertThat(r.ratingChange()).isNegative();
        verifyNoInteractions(assignments);
    }

    @Test
    void resolvingAnAlreadySolvedPuzzleDoesNotChangeTheRating() {
        when(attempts.existsByStudentIdAndPuzzleIdAndSolvedTrue(student.getId(), puzzle.getId())).thenReturn(true);
        PuzzleAttemptResponse r = service.attempt(puzzle.getId(), new PuzzleAttemptRequest(List.of("f3f7"), 5000, null), user);
        assertThat(r.solved()).isTrue();
        assertThat(r.ratingChange()).isZero();
    }

    @Test
    void aSolvedAssignmentPuzzleCompletesTheItem() {
        UUID itemId = UUID.randomUUID();
        when(assignments.completePuzzleItem(itemId, puzzle.getId(), student.getId(), Batch.ROAD_TO_FIDE_RATED)).thenReturn(true);
        PuzzleAttemptResponse r = service.attempt(puzzle.getId(), new PuzzleAttemptRequest(List.of("f3f7"), 5000, itemId), user);
        assertThat(r.assignmentItemCompleted()).isTrue();
    }
}
