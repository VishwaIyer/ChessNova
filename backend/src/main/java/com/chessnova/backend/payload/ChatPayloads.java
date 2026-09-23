package com.chessnova.backend.payload;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.ChatMessage;
import com.chessnova.backend.domain.Role;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class ChatPayloads {
    private ChatPayloads() {
    }

    /** Students always post to their own batch; admins must say which batch. */
    public record ChatMessageRequest(@NotBlank @Size(max = 1000) String body, Batch batch) {
    }

    public record ChatMessageResponse(UUID id, Batch batch, UUID senderId, String senderName, Role senderRole,
                                      String body, boolean deleted, Instant createdAt) {
        public static ChatMessageResponse from(ChatMessage m) {
            return new ChatMessageResponse(m.getId(), m.getBatch(),
                    m.getSender() == null ? null : m.getSender().getId(), m.getSenderName(), m.getSenderRole(),
                    m.isDeleted() ? null : m.getBody(), m.isDeleted(), m.getCreatedAt());
        }
    }

    /** Pushed to /topic/chat/{batch}. {@code type} is MESSAGE or DELETED. */
    public record ChatEvent(String type, ChatMessageResponse message) {
    }
}
