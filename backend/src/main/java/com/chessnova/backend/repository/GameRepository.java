package com.chessnova.backend.repository;

import com.chessnova.backend.domain.Game;
import com.chessnova.backend.domain.GameStatus;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface GameRepository extends JpaRepository<Game, UUID> {
    @Query("""
            select g from Game g
            join fetch g.white w join fetch w.user
            join fetch g.black b join fetch b.user
            left join fetch g.tournament
            where g.id = :id""")
    Optional<Game> findDetailedById(@Param("id") UUID id);

    /** Active games whose side to move has run out of time. */
    @Query("select g.id from Game g where g.status = :status and g.turnDeadline <= :now")
    List<UUID> findIdsPastDeadline(@Param("status") GameStatus status, @Param("now") Instant now, Pageable pageable);

    @Query("""
            select g from Game g
            join fetch g.white w join fetch w.user
            join fetch g.black b join fetch b.user
            left join fetch g.tournament
            where g.status = :status and (w.id = :studentId or b.id = :studentId)
            order by g.createdAt desc""")
    List<Game> findForStudent(@Param("studentId") UUID studentId, @Param("status") GameStatus status, Pageable pageable);

    @Query("""
            select g from Game g
            join fetch g.white w join fetch w.user
            join fetch g.black b join fetch b.user
            left join fetch g.tournament
            where g.status = :status
            order by g.createdAt desc""")
    List<Game> findByStatusDetailed(@Param("status") GameStatus status, Pageable pageable);
}
