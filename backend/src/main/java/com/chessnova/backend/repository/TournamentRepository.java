package com.chessnova.backend.repository;

import com.chessnova.backend.domain.Tournament;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface TournamentRepository extends JpaRepository<Tournament, UUID> {
    List<Tournament> findAllByOrderByStartsAtDesc();
}
