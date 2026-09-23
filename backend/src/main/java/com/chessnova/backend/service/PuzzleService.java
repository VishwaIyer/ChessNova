package com.chessnova.backend.service;

import com.chessnova.backend.domain.Puzzle;
import com.chessnova.backend.domain.PuzzleAttempt;
import com.chessnova.backend.domain.StudentProfile;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.DashboardPayloads.DayCount;
import com.chessnova.backend.payload.DashboardPayloads.PuzzleStats;
import com.chessnova.backend.payload.PuzzlePayloads.*;
import com.chessnova.backend.repository.PuzzleAttemptRepository;
import com.chessnova.backend.repository.PuzzleRepository;
import com.chessnova.backend.repository.StudentProfileRepository;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.chess.ChessRules;
import com.chessnova.backend.service.chess.RatingCalculator;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.sql.Date;
import java.time.*;
import java.util.*;

/** Serves puzzles near the student's rating, checks answers on the server and keeps the puzzle rating. */
@Service
@RequiredArgsConstructor
public class PuzzleService {
    private static final int[] WINDOWS = {150, 300, 600, 3000};

    private final PuzzleRepository puzzles;
    private final PuzzleAttemptRepository attempts;
    private final StudentProfileRepository students;
    private final AssignmentService assignments;
    private final Clock clock;

    @Transactional(readOnly = true)
    public PuzzleResponse next(UserDetailsImpl user, String theme) {
        UUID studentId = user.requireStudentId();
        int rating = students.findById(studentId).map(StudentProfile::getPuzzleRating).orElse(1200);
        String t = theme == null ? "" : theme.trim();
        for (int window : WINDOWS) {
            Optional<Puzzle> p = puzzles.findRandomUnattempted(rating - window, rating + window, t, studentId);
            if (p.isPresent()) {
                return PuzzleResponse.from(p.get());
            }
        }
        // Everything nearby has been tried: allow repeats rather than showing nothing.
        return puzzles.findRandom(0, 4000, t).map(PuzzleResponse::from)
                .orElseThrow(() -> ApiException.notFound("Puzzle"));
    }

    @Transactional(readOnly = true)
    public PuzzleResponse get(UUID id) {
        return PuzzleResponse.from(load(id));
    }

    @Transactional
    public PuzzleAttemptResponse attempt(UUID puzzleId, PuzzleAttemptRequest request, UserDetailsImpl user) {
        UUID studentId = user.requireStudentId();
        Puzzle puzzle = load(puzzleId);
        StudentProfile student = students.findById(studentId).orElseThrow(() -> ApiException.notFound("Student"));
        boolean solved = ChessRules.isPuzzleSolved(puzzle.getFen(), puzzle.solutionMoves(), request.moves());

        // Re-solving an already solved puzzle does not move the rating again.
        boolean alreadySolved = attempts.existsByStudentIdAndPuzzleIdAndSolvedTrue(studentId, puzzleId);
        int before = student.getPuzzleRating();
        int after = alreadySolved ? before : RatingCalculator.puzzleRating(before, puzzle.getRating(), solved);
        student.setPuzzleRating(after);
        attempts.save(PuzzleAttempt.builder()
                .student(student)
                .puzzle(puzzle)
                .solved(solved)
                .timeMs(request.timeMs())
                .ratingBefore(before)
                .ratingAfter(after)
                .attemptedAt(clock.instant())
                .build());

        boolean itemCompleted = solved && request.assignmentItemId() != null
                && assignments.completePuzzleItem(request.assignmentItemId(), puzzleId, studentId, user.getBatch());
        return new PuzzleAttemptResponse(solved, before, after, after - before, puzzle.solutionMoves(), itemCompleted);
    }

    @Transactional(readOnly = true)
    public PuzzleStats stats(StudentProfile student) {
        UUID id = student.getId();
        long attempted = attempts.countByStudentId(id);
        long solved = attempts.countByStudentIdAndSolvedTrue(id);
        LocalDate today = LocalDate.now(clock.withZone(ZoneOffset.UTC));
        Instant since = today.minusDays(364).atStartOfDay(ZoneOffset.UTC).toInstant();
        Map<LocalDate, Integer> perDay = new TreeMap<>();
        for (Object[] row : attempts.solvedPerDay(id, since)) {
            LocalDate day = row[0] instanceof Date d ? d.toLocalDate() : (LocalDate) row[0];
            perDay.put(day, ((Number) row[1]).intValue());
        }
        int streak = 0;
        LocalDate cursor = perDay.containsKey(today) ? today : today.minusDays(1);
        while (perDay.containsKey(cursor)) {
            streak++;
            cursor = cursor.minusDays(1);
        }
        List<DayCount> calendar = perDay.entrySet().stream().map(e -> new DayCount(e.getKey(), e.getValue())).toList();
        int accuracy = attempted == 0 ? 0 : (int) Math.round(100.0 * solved / attempted);
        return new PuzzleStats(attempted, solved, accuracy, student.getPuzzleRating(),
                perDay.getOrDefault(today, 0), streak, calendar);
    }

    // ----- admin ------------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public Page<PuzzleResponse> search(int minRating, int maxRating, String theme, int page, int size) {
        return puzzles.search(minRating, maxRating, theme == null ? "" : theme.trim(),
                PageRequest.of(Math.max(0, page), Math.min(100, Math.max(1, size)))).map(PuzzleResponse::from);
    }

    @Transactional
    public PuzzleResponse create(PuzzleRequest request) {
        String fen = request.fen().trim();
        List<String> solution = Arrays.stream(request.solution().trim().split("\\s+")).toList();
        if (!ChessRules.isValidFen(fen)) {
            throw ApiException.badRequest("INVALID_FEN", "The position (FEN) is not valid");
        }
        try {
            ChessRules.replay(fen, solution);
        } catch (RuntimeException e) {
            throw ApiException.badRequest("INVALID_SOLUTION", "The solution contains an illegal move");
        }
        Puzzle puzzle = Puzzle.builder()
                .fen(fen)
                .solution(String.join(" ", solution))
                .lastMove(request.lastMove())
                .rating(request.rating())
                .themes(request.themes() == null ? "" : request.themes().trim())
                .build();
        return PuzzleResponse.from(puzzles.save(puzzle));
    }

    @Transactional
    public void delete(UUID id) {
        puzzles.deleteById(id);
    }

    private Puzzle load(UUID id) {
        return puzzles.findById(id).orElseThrow(() -> ApiException.notFound("Puzzle"));
    }
}
