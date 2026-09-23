package com.chessnova.backend.repository;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.ChatMessage;
import org.springframework.data.domain.Pageable;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    /** Newest first; the caller reverses for display. */
    @Query("select m from ChatMessage m where m.batch = :batch and m.createdAt < :before order by m.createdAt desc")
    List<ChatMessage> findPage(@Param("batch") Batch batch, @Param("before") Instant before, Pageable pageable);
}
