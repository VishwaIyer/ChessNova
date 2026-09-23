package com.chessnova.backend.repository;

import com.chessnova.backend.domain.PuzzleAttempt;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface PuzzleAttemptRepository extends JpaRepository<PuzzleAttempt, UUID> {
    long countByStudentId(UUID studentId);

    long countByStudentIdAndSolvedTrue(UUID studentId);

    boolean existsByStudentIdAndPuzzleIdAndSolvedTrue(UUID studentId, UUID puzzleId);

    /** Rows of [date (UTC day), number of puzzles solved that day]. */
    @Query(value = """
            select cast(timezone('UTC', a.attempted_at) as date) as day, count(*) as solved
            from puzzle_attempts a
            where a.student_id = :studentId and a.solved = true and a.attempted_at >= :since
            group by day order by day""", nativeQuery = true)
    List<Object[]> solvedPerDay(@Param("studentId") UUID studentId, @Param("since") Instant since);
}
