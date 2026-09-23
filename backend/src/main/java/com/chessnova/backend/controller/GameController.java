package com.chessnova.backend.controller;

import com.chessnova.backend.payload.GamePayloads.FairPlayEventRequest;
import com.chessnova.backend.payload.GamePayloads.GameState;
import com.chessnova.backend.payload.GamePayloads.MoveRequest;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.FairPlayService;
import com.chessnova.backend.service.GameService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

/** Live game commands. Every change is also pushed to both players on /topic/games/{id}. */
@RestController
@RequestMapping("/api/v1/games")
@RequiredArgsConstructor
public class GameController {
    private final GameService gameService;
    private final FairPlayService fairPlayService;

    @GetMapping("/{id}")
    public GameState get(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl user) {
        return gameService.getState(id, user);
    }

    @PostMapping("/{id}/moves")
    public GameState move(@PathVariable UUID id, @Valid @RequestBody MoveRequest request,
                          @AuthenticationPrincipal UserDetailsImpl user) {
        return gameService.move(id, user, request);
    }

    @PostMapping("/{id}/resign")
    public GameState resign(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl user) {
        return gameService.resign(id, user);
    }

    /** Offer a draw, or accept the opponent's offer. */
    @PostMapping("/{id}/draw")
    public GameState offerDraw(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl user) {
        return gameService.offerDraw(id, user);
    }

    @DeleteMapping("/{id}/draw")
    public GameState declineDraw(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl user) {
        return gameService.declineDraw(id, user);
    }

    @PostMapping("/{id}/fair-play-events")
    public ResponseEntity<Void> fairPlayEvent(@PathVariable UUID id, @Valid @RequestBody FairPlayEventRequest request,
                                              @AuthenticationPrincipal UserDetailsImpl user) {
        fairPlayService.recordEvent(id, request, user);
        return ResponseEntity.noContent().build();
    }
}
