package com.chessnova.backend.repository;

import com.chessnova.backend.domain.AssignmentItem;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Optional;
import java.util.UUID;

public interface AssignmentItemRepository extends JpaRepository<AssignmentItem, UUID> {
    @Query("select i from AssignmentItem i join fetch i.assignment a left join fetch a.student where i.id = :id")
    Optional<AssignmentItem> findWithAssignmentById(@Param("id") UUID id);
}
