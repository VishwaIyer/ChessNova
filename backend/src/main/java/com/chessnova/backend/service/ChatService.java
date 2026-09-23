package com.chessnova.backend.service;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.ChatMessage;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.ChatPayloads.*;
import com.chessnova.backend.repository.ChatMessageRepository;
import com.chessnova.backend.repository.UserRepository;
import com.chessnova.backend.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.ArrayList;
import java.util.Collections;
import java.util.List;
import java.util.Map;
import java.util.UUID;
import java.util.concurrent.ConcurrentHashMap;

/** One chat room per batch. Students talk in their own batch's room; admins can post in and moderate both. */
@Service
@RequiredArgsConstructor
public class ChatService {
    private static final Duration MIN_GAP = Duration.ofMillis(800);

    private final ChatMessageRepository messages;
    private final UserRepository users;
    private final NotificationService notifications;
    private final Clock clock;
    private final Map<UUID, Instant> lastMessageAt = new ConcurrentHashMap<>();

    @Transactional(readOnly = true)
    public List<ChatMessageResponse> history(UserDetailsImpl user, Batch requestedBatch, Instant before, int limit) {
        Batch batch = batchFor(user, requestedBatch);
        List<ChatMessage> page = messages.findPage(batch, before == null ? clock.instant().plusSeconds(1) : before,
                PageRequest.of(0, Math.min(Math.max(limit, 1), 100)));
        List<ChatMessageResponse> result = new ArrayList<>(page.stream().map(ChatMessageResponse::from).toList());
        Collections.reverse(result); // oldest first for display
        return result;
    }

    @Transactional
    public ChatMessageResponse send(UserDetailsImpl user, ChatMessageRequest request) {
        Batch batch = batchFor(user, request.batch());
        Instant now = clock.instant();
        Instant previous = lastMessageAt.put(user.getUserId(), now);
        if (previous != null && Duration.between(previous, now).compareTo(MIN_GAP) < 0) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "SLOW_DOWN", "You are sending messages too quickly");
        }
        ChatMessage message = messages.save(ChatMessage.builder()
                .batch(batch)
                .sender(users.getReferenceById(user.getUserId()))
                .senderName(user.getFullName())
                .senderRole(user.getRole())
                .body(request.body().strip())
                .createdAt(now)
                .build());
        ChatMessageResponse response = ChatMessageResponse.from(message);
        notifications.chat(batch, new ChatEvent("MESSAGE", response));
        return response;
    }

    @Transactional
    public void delete(UUID messageId) {
        ChatMessage message = messages.findById(messageId).orElseThrow(() -> ApiException.notFound("Message"));
        message.setDeleted(true);
        notifications.chat(message.getBatch(), new ChatEvent("DELETED", ChatMessageResponse.from(message)));
    }

    private static Batch batchFor(UserDetailsImpl user, Batch requested) {
        if (user.isAdmin()) {
            if (requested == null) {
                throw ApiException.badRequest("BATCH_REQUIRED", "Choose which batch's chat to use");
            }
            return requested;
        }
        return user.requireBatch();
    }
}
