package com.chessnova.backend.payload;

import com.chessnova.backend.domain.AssignmentItemType;
import com.chessnova.backend.domain.Batch;
import jakarta.validation.Valid;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotEmpty;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.List;
import java.util.UUID;

public final class AssignmentPayloads {
    private AssignmentPayloads() {
    }

    public record AssignmentItemRequest(
            @NotNull AssignmentItemType type,
            @NotBlank @Size(max = 100) String ref,
            @Size(max = 200) String title) {
    }

    /** Set either {@code batch} or {@code studentId}, not both. */
    public record AssignmentRequest(
            @NotBlank @Size(max = 200) String title,
            @Size(max = 4000) String description,
            Batch batch,
            UUID studentId,
            Instant dueAt,
            @NotEmpty @Size(max = 50) List<@Valid AssignmentItemRequest> items) {
    }

    public record AssignmentItemResponse(UUID id, AssignmentItemType type, String ref, String title,
                                         boolean completed, Instant completedAt) {
    }

    public record AssignmentResponse(UUID id, String title, String description, Batch batch, String batchName,
                                     UUID studentId, String studentName, Instant dueAt, Instant createdAt,
                                     List<AssignmentItemResponse> items, int completedCount, int totalCount,
                                     boolean overdue) {
    }

    public record StudentProgress(UUID studentId, String fullName, int completed) {
    }

    public record AssignmentProgressResponse(UUID assignmentId, String title, int totalItems,
                                             List<StudentProgress> students) {
    }
}
