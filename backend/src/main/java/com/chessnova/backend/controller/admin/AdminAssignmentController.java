package com.chessnova.backend.controller.admin;

import com.chessnova.backend.payload.AssignmentPayloads.*;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.AssignmentService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin/assignments")
@RequiredArgsConstructor
public class AdminAssignmentController {
    private final AssignmentService assignmentService;

    @GetMapping
    public List<AssignmentResponse> list() {
        return assignmentService.allForAdmin();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public AssignmentResponse create(@Valid @RequestBody AssignmentRequest request,
                                     @AuthenticationPrincipal UserDetailsImpl admin) {
        return assignmentService.create(request, admin);
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> delete(@PathVariable UUID id) {
        assignmentService.delete(id);
        return ResponseEntity.noContent().build();
    }

    /** How far each targeted student has got. */
    @GetMapping("/{id}/progress")
    public AssignmentProgressResponse progress(@PathVariable UUID id) {
        return assignmentService.progress(id);
    }
}
