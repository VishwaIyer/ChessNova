package com.chessnova.backend.controller.admin;

import com.chessnova.backend.payload.TournamentPayloads.*;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.TournamentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminTournamentController {
    private final TournamentService tournamentService;

    @PostMapping("/tournaments")
    @ResponseStatus(HttpStatus.CREATED)
    public TournamentSummary create(@Valid @RequestBody TournamentRequest request) {
        return tournamentService.create(request);
    }

    @PutMapping("/tournaments/{id}")
    public TournamentSummary update(@PathVariable UUID id, @Valid @RequestBody TournamentRequest request) {
        return tournamentService.update(id, request);
    }

    @DeleteMapping("/tournaments/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        tournamentService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /** Close registration, seed the players and start round 1 (games begin immediately). */
    @PostMapping("/tournaments/{id}/start")
    public TournamentDetail start(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl admin) {
        return tournamentService.start(id, admin);
    }

    /** Pair and start the next round, or complete the tournament after the last round. */
    @PostMapping("/tournaments/{id}/next-round")
    public TournamentDetail nextRound(@PathVariable UUID id, @AuthenticationPrincipal UserDetailsImpl admin) {
        return tournamentService.nextRound(id, admin);
    }

    @PutMapping("/pairings/{id}/result")
    public ResponseEntity<Void> setResult(@PathVariable UUID id, @Valid @RequestBody PairingResultRequest request) {
        tournamentService.setPairingResult(id, request.result());
        return ResponseEntity.noContent().build();
    }
}
