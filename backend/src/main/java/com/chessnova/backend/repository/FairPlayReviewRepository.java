package com.chessnova.backend.repository;

import com.chessnova.backend.domain.FairPlayReview;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.Collection;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface FairPlayReviewRepository extends JpaRepository<FairPlayReview, UUID> {
    Optional<FairPlayReview> findByGameIdAndStudentId(UUID gameId, UUID studentId);

    List<FairPlayReview> findByGameIdIn(Collection<UUID> gameIds);
}
