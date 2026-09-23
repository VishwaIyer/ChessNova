package com.chessnova.backend.repository;

import com.chessnova.backend.domain.Assignment;
import com.chessnova.backend.domain.Batch;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AssignmentRepository extends JpaRepository<Assignment, UUID> {
    /** Everything a student has to do: assignments for their batch plus ones set just for them. */
    @Query("""
            select distinct a from Assignment a left join fetch a.items
            where a.batch = :batch or a.student.id = :studentId
            order by a.dueAt asc nulls last, a.createdAt desc""")
    List<Assignment> findForStudent(@Param("batch") Batch batch, @Param("studentId") UUID studentId);

    @Query("""
            select distinct a from Assignment a left join fetch a.items
            left join fetch a.student s left join fetch s.user
            order by a.createdAt desc""")
    List<Assignment> findAllForAdmin();

    @Query("""
            select a from Assignment a left join fetch a.items
            left join fetch a.student s left join fetch s.user
            where a.id = :id""")
    Optional<Assignment> findDetailedById(@Param("id") UUID id);
}
