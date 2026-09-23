package com.chessnova.backend.repository;

import com.chessnova.backend.domain.GameMove;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface GameMoveRepository extends JpaRepository<GameMove, UUID> {
    List<GameMove> findByGameIdOrderByPlyAsc(UUID gameId);
}
