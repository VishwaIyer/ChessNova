package com.chessnova.backend.controller;

import com.chessnova.backend.domain.TrainingArea;
import com.chessnova.backend.payload.AssignmentPayloads.AssignmentResponse;
import com.chessnova.backend.payload.DashboardPayloads.DashboardResponse;
import com.chessnova.backend.payload.DashboardPayloads.TrainingProgressResponse;
import com.chessnova.backend.payload.GamePayloads.GameSummary;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.AssignmentService;
import com.chessnova.backend.service.DashboardService;
import com.chessnova.backend.service.GameService;
import com.chessnova.backend.service.TrainingProgressService;
import com.fasterxml.jackson.databind.JsonNode;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/**
 * The signed-in student's own data. Nothing here takes a student id from the request: it always comes
 * from the login, so one student can never read or change another's data.
 */
@RestController
@RequestMapping("/api/v1/me")
@RequiredArgsConstructor
public class DashboardController {
    private final DashboardService dashboardService;
    private final AssignmentService assignmentService;
    private final TrainingProgressService progressService;
    private final GameService gameService;

    @GetMapping("/dashboard")
    public DashboardResponse dashboard(@AuthenticationPrincipal UserDetailsImpl user) {
        return dashboardService.forStudent(user.requireStudentId());
    }

    @GetMapping("/assignments")
    public List<AssignmentResponse> assignments(@AuthenticationPrincipal UserDetailsImpl user) {
        return assignmentService.forStudent(user.requireStudentId(), user.getBatch());
    }

    @PostMapping("/assignments/items/{itemId}/complete")
    public ResponseEntity<Void> completeItem(@PathVariable UUID itemId, @AuthenticationPrincipal UserDetailsImpl user) {
        assignmentService.completeItem(itemId, user);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/progress/{area}")
    public TrainingProgressResponse progress(@PathVariable TrainingArea area, @AuthenticationPrincipal UserDetailsImpl user) {
        return progressService.get(user.requireStudentId(), area);
    }

    @PutMapping("/progress/{area}")
    public TrainingProgressResponse saveProgress(@PathVariable TrainingArea area, @RequestBody JsonNode data,
                                                 @AuthenticationPrincipal UserDetailsImpl user) {
        return progressService.save(user.requireStudentId(), area, data);
    }

    /** The live game this student is playing right now, if any (204 when there is none). */
    @GetMapping("/games/active")
    public ResponseEntity<GameSummary> activeGame(@AuthenticationPrincipal UserDetailsImpl user) {
        GameSummary game = gameService.activeGameFor(user.requireStudentId());
        return game == null ? ResponseEntity.noContent().build() : ResponseEntity.ok(game);
    }

    @GetMapping("/games")
    public List<GameSummary> recentGames(@AuthenticationPrincipal UserDetailsImpl user,
                                         @RequestParam(defaultValue = "20") int limit) {
        return gameService.recentGamesFor(user.requireStudentId(), Math.min(Math.max(limit, 1), 100));
    }
}
