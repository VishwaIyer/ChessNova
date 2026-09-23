package com.chessnova.backend.repository;

import com.chessnova.backend.domain.AssignmentCompletion;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.Collection;
import java.util.List;
import java.util.UUID;

public interface AssignmentCompletionRepository extends JpaRepository<AssignmentCompletion, UUID> {
    boolean existsByItemIdAndStudentId(UUID itemId, UUID studentId);

    @Query("select c from AssignmentCompletion c where c.student.id = :studentId and c.item.id in :itemIds")
    List<AssignmentCompletion> findForStudentAndItems(@Param("studentId") UUID studentId,
                                                      @Param("itemIds") Collection<UUID> itemIds);

    /** Rows of [student id, completed item count] for one assignment. */
    @Query("""
            select c.student.id, count(c) from AssignmentCompletion c
            where c.item.assignment.id = :assignmentId group by c.student.id""")
    List<Object[]> countByStudentForAssignment(@Param("assignmentId") UUID assignmentId);
}
