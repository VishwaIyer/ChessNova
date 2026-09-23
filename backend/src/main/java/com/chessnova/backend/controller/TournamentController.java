package com.chessnova.backend.controller;

import com.chessnova.backend.payload.TournamentPayloads.TournamentDetail;
import com.chessnova.backend.payload.TournamentPayloads.TournamentSummary;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.TournamentService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Every tournament is visible to every student, whatever their batch. */
@RestController
@RequestMapping("/api/v1/tournaments")
@RequiredArgsConstructor
public class TournamentController {
    private final TournamentService tournamentService;

    @GetMapping
    public List<TournamentSummary> list(@AuthenticationPrincipal UserDetailsImpl user) {
        return tournamentService.list(user);
    }

    @GetMapping("/{id}")
    public TournamentDetail detail(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl user) {
        return tournamentService.detail(id, user);
    }

    @PostMapping("/{id}/registration")
    public ResponseEntity<Void> register(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl user) {
        tournamentService.register(id, user);
        return ResponseEntity.noContent().build();
    }

    @DeleteMapping("/{id}/registration")
    public ResponseEntity<Void> withdraw(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl user) {
        tournamentService.withdraw(id, user);
        return ResponseEntity.noContent().build();
    }
}
