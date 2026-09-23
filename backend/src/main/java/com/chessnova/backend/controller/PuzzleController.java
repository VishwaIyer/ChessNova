package com.chessnova.backend.controller;

import com.chessnova.backend.payload.PuzzlePayloads.PuzzleAttemptRequest;
import com.chessnova.backend.payload.PuzzlePayloads.PuzzleAttemptResponse;
import com.chessnova.backend.payload.PuzzlePayloads.PuzzleResponse;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.PuzzleService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.UUID;

@RestController
@RequestMapping("/api/v1/puzzles")
@RequiredArgsConstructor
public class PuzzleController {
    private final PuzzleService puzzleService;

    /** A puzzle near the student's puzzle rating that they have not tried yet. */
    @GetMapping("/next")
    public PuzzleResponse next(@AuthenticationPrincipal UserDetailsImpl user,
                               @RequestParam(required = false) String theme) {
        return puzzleService.next(user, theme);
    }

    @GetMapping("/{id}")
    public PuzzleResponse get(@PathVariable UUID id) {
        return puzzleService.get(id);
    }

    @PostMapping("/{id}/attempts")
    public PuzzleAttemptResponse attempt(@PathVariable UUID id, @Valid @RequestBody PuzzleAttemptRequest request,
                                         @AuthenticationPrincipal UserDetailsImpl user) {
        return puzzleService.attempt(id, request, user);
    }
}
