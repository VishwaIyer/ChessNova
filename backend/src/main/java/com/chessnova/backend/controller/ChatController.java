package com.chessnova.backend.controller;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.payload.ChatPayloads.ChatMessageRequest;
import com.chessnova.backend.payload.ChatPayloads.ChatMessageResponse;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.ChatService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.List;

/** Batch chat. Students always use their own batch; admins pass {@code batch}. New messages are pushed live. */
@RestController
@RequestMapping("/api/v1/chat/messages")
@RequiredArgsConstructor
public class ChatController {
    private final ChatService chatService;

    @GetMapping
    public List<ChatMessageResponse> history(@AuthenticationPrincipal UserDetailsImpl user,
                                             @RequestParam(required = false) Batch batch,
                                             @RequestParam(required = false) Instant before,
                                             @RequestParam(defaultValue = "50") int limit) {
        return chatService.history(user, batch, before, limit);
    }

    @PostMapping
    public ChatMessageResponse send(@AuthenticationPrincipal UserDetailsImpl user,
                                    @Valid @RequestBody ChatMessageRequest request) {
        return chatService.send(user, request);
    }
}
