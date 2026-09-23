package com.chessnova.backend.controller.admin;

import com.chessnova.backend.service.ChatService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.DeleteMapping;
import org.springframework.web.bind.annotation.PathVariable;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/chat/messages")
@RequiredArgsConstructor
public class AdminChatController {
    private final ChatService chatService;

    /** Hides a message for everyone (kept in the database for the record). */
    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        chatService.delete(id);
        return ResponseEntity.noContent().build();
    }
}
