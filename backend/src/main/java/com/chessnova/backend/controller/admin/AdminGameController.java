package com.chessnova.backend.controller.admin;

import com.chessnova.backend.domain.GameStatus;
import com.chessnova.backend.payload.GamePayloads.*;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.FairPlayService;
import com.chessnova.backend.service.GameService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Watching live games, adjudicating stuck ones and reviewing finished games for fair play. */
@RestController
@RequestMapping("/api/v1/admin/games")
@RequiredArgsConstructor
public class AdminGameController {
    private final FairPlayService fairPlayService;
    private final GameService gameService;

    @GetMapping
    public List<AdminGameRow> list(@RequestParam(defaultValue = "FINISHED") GameStatus status,
                                   @RequestParam(defaultValue = "50") int limit) {
        return fairPlayService.listGames(status, limit);
    }

    @GetMapping("/{id}/fair-play")
    public FairPlayReport report(@PathVariable UUID id) {
        return fairPlayService.report(id);
    }

    @PostMapping("/{id}/fair-play-reviews")
    public ReviewResponse review(@PathVariable UUID id, @Valid @RequestBody FairPlayReviewRequest request,
                                 @AuthenticationPrincipal UserDetailsImpl admin) {
        return fairPlayService.saveReview(id, request, admin);
    }

    @PostMapping("/{id}/adjudicate")
    public GameState adjudicate(@PathVariable UUID id, @Valid @RequestBody GameResultRequest request) {
        return gameService.adjudicate(id, request.result());
    }
}
