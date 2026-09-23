package com.chessnova.backend.repository;

import com.chessnova.backend.domain.TournamentPairing;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TournamentPairingRepository extends JpaRepository<TournamentPairing, UUID> {
    @Query("""
            select p from TournamentPairing p
            left join fetch p.white w left join fetch w.user
            left join fetch p.black b left join fetch b.user
            left join fetch p.game
            where p.tournament.id = :tournamentId
            order by p.round, p.board""")
    List<TournamentPairing> findAllWithPlayers(@Param("tournamentId") UUID tournamentId);

    @Query("select p from TournamentPairing p join fetch p.tournament where p.game.id = :gameId")
    Optional<TournamentPairing> findByGameId(@Param("gameId") UUID gameId);

    long countByTournamentIdAndRoundAndResultIsNull(UUID tournamentId, int round);
}
