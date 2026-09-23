package com.chessnova.backend.repository;

import com.chessnova.backend.domain.FairPlayEvent;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface FairPlayEventRepository extends JpaRepository<FairPlayEvent, UUID> {
    long countByGameIdAndStudentId(UUID gameId, UUID studentId);

    List<FairPlayEvent> findByGameIdOrderByCreatedAtAsc(UUID gameId);

    /** Rows of [game id, student id, event count, total time away in ms]. */
    @Query("""
            select e.game.id, e.student.id, count(e), coalesce(sum(e.durationMs), 0)
            from FairPlayEvent e where e.game.id in :gameIds
            group by e.game.id, e.student.id""")
    List<Object[]> summarize(@Param("gameIds") Collection<UUID> gameIds);
}
