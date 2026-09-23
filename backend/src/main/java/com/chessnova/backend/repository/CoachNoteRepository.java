package com.chessnova.backend.repository;

import com.chessnova.backend.domain.CoachNote;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.UUID;

public interface CoachNoteRepository extends JpaRepository<CoachNote, UUID> {
    @Query("select n from CoachNote n left join fetch n.author where n.student.id = :studentId order by n.createdAt desc")
    List<CoachNote> findByStudent(@Param("studentId") UUID studentId, Pageable pageable);
}
