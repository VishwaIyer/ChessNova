package com.chessnova.backend.repository;

import com.chessnova.backend.domain.TournamentRegistration;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TournamentRegistrationRepository extends JpaRepository<TournamentRegistration, UUID> {
    Optional<TournamentRegistration> findByTournamentIdAndStudentId(UUID tournamentId, UUID studentId);

    @Query("""
            select r from TournamentRegistration r join fetch r.student s join fetch s.user
            where r.tournament.id = :tournamentId
            order by r.seed asc nulls last, r.registeredAt asc""")
    List<TournamentRegistration> findWithStudents(@Param("tournamentId") UUID tournamentId);

    /** Rows of [tournament id, number of registered players]. */
    @Query("select r.tournament.id, count(r) from TournamentRegistration r group by r.tournament.id")
    List<Object[]> countPerTournament();

    @Query("select r.tournament.id from TournamentRegistration r where r.student.id = :studentId")
    List<UUID> findTournamentIdsForStudent(@Param("studentId") UUID studentId);
}
