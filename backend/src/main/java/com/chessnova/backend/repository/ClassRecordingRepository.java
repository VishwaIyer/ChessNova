package com.chessnova.backend.repository;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.ClassRecording;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;
import java.util.UUID;

public interface ClassRecordingRepository extends JpaRepository<ClassRecording, UUID> {
    List<ClassRecording> findByBatchOrderByRecordedAtDescCreatedAtDesc(Batch batch);

    List<ClassRecording> findAllByOrderByCreatedAtDesc();
}
