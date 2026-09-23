package com.chessnova.backend.repository;

import com.chessnova.backend.domain.TrainingArea;
import com.chessnova.backend.domain.TrainingProgress;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface TrainingProgressRepository extends JpaRepository<TrainingProgress, UUID> {
    Optional<TrainingProgress> findByStudentIdAndArea(UUID studentId, TrainingArea area);

    List<TrainingProgress> findByStudentId(UUID studentId);
}
