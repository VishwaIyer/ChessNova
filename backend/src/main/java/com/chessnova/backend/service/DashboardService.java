package com.chessnova.backend.service;

import com.chessnova.backend.domain.StudentProfile;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.AdminPayloads.StudentResponse;
import com.chessnova.backend.payload.AssignmentPayloads.AssignmentResponse;
import com.chessnova.backend.payload.DashboardPayloads.*;
import com.chessnova.backend.repository.RatingHistoryRepository;
import com.chessnova.backend.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.UUID;

/** Everything on the student's home screen in one request. */
@Service
@RequiredArgsConstructor
public class DashboardService {
    private final StudentProfileRepository students;
    private final AssignmentService assignments;
    private final PuzzleService puzzles;
    private final ClassService classes;
    private final GameService games;
    private final AccountService accounts;
    private final RatingHistoryRepository ratingHistory;

    @Transactional(readOnly = true)
    public DashboardResponse forStudent(UUID studentId) {
        StudentProfile profile = students.findWithUserById(studentId).orElseThrow(() -> ApiException.notFound("Student"));

        List<AssignmentResponse> all = assignments.forStudent(studentId, profile.getBatch());
        int totalItems = all.stream().mapToInt(AssignmentResponse::totalCount).sum();
        int doneItems = all.stream().mapToInt(AssignmentResponse::completedCount).sum();
        int overdue = (int) all.stream().filter(AssignmentResponse::overdue).count();
        List<AssignmentResponse> upcoming = all.stream()
                .filter(a -> a.completedCount() < a.totalCount())
                .limit(5)
                .toList();

        List<RatingPoint> history = ratingHistory.findByStudentIdOrderByRecordedAtAsc(studentId).stream()
                .map(h -> new RatingPoint(h.getRecordedAt(), h.getRating()))
                .toList();

        return new DashboardResponse(
                StudentResponse.from(profile),
                new AssignmentSummary(totalItems, doneItems, overdue, upcoming),
                puzzles.stats(profile),
                classes.nextClassFor(profile.getBatch()),
                games.activeGameFor(studentId),
                history,
                accounts.notesFor(studentId, 5));
    }
}
