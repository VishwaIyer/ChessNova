package com.chessnova.backend.repository;

import com.chessnova.backend.domain.Puzzle;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface PuzzleRepository extends JpaRepository<Puzzle, UUID> {
    boolean existsBySource(String source);

    /** A random puzzle in the rating window the student has never tried. Theme "" means any theme. */
    @Query(value = """
            select * from puzzles p
            where p.rating between :min and :max
              and (:theme = '' or (' ' || p.themes || ' ') like ('% ' || :theme || ' %'))
              and not exists (select 1 from puzzle_attempts a where a.puzzle_id = p.id and a.student_id = :studentId)
            order by random() limit 1""", nativeQuery = true)
    Optional<Puzzle> findRandomUnattempted(@Param("min") int min, @Param("max") int max,
                                           @Param("theme") String theme, @Param("studentId") UUID studentId);

    @Query(value = """
            select * from puzzles p
            where p.rating between :min and :max
              and (:theme = '' or (' ' || p.themes || ' ') like ('% ' || :theme || ' %'))
            order by random() limit 1""", nativeQuery = true)
    Optional<Puzzle> findRandom(@Param("min") int min, @Param("max") int max, @Param("theme") String theme);

    @Query("""
            select p from Puzzle p
            where p.rating between :min and :max
              and (:theme = '' or concat(' ', p.themes, ' ') like concat('% ', :theme, ' %'))
            order by p.rating, p.id""")
    Page<Puzzle> search(@Param("min") int min, @Param("max") int max, @Param("theme") String theme, Pageable pageable);
}
