package com.chessnova.backend.repository;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.ClassSchedule;
import org.springframework.data.jpa.repository.JpaRepository;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface ClassScheduleRepository extends JpaRepository<ClassSchedule, UUID> {
    List<ClassSchedule> findByBatchAndStartsAtBetweenOrderByStartsAtAsc(Batch batch, Instant from, Instant to);

    List<ClassSchedule> findByBatchAndStartsAtAfterOrderByStartsAtAsc(Batch batch, Instant after);

    List<ClassSchedule> findAllByOrderByStartsAtDesc();
}
