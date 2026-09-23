package com.chessnova.backend.payload;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.ClassRecording;
import com.chessnova.backend.domain.ClassSchedule;
import jakarta.validation.constraints.*;

import java.time.Instant;
import java.util.UUID;

public final class ClassPayloads {
    private static final String URL_PATTERN = "^https?://\\S+$";

    private ClassPayloads() {
    }

    public record ClassSessionRequest(
            @NotNull Batch batch,
            @NotBlank @Size(max = 200) String title,
            @Size(max = 4000) String description,
            @NotNull Instant startsAt,
            @Min(15) @Max(480) int durationMinutes,
            @NotBlank @Size(max = 500) @Pattern(regexp = URL_PATTERN, message = "must be a web link") String meetingLink) {
    }

    public record ClassSessionResponse(UUID id, Batch batch, String batchName, String title, String description,
                                       Instant startsAt, int durationMinutes, String meetingLink) {
        public static ClassSessionResponse from(ClassSchedule c) {
            return new ClassSessionResponse(c.getId(), c.getBatch(), c.getBatch().getDisplayName(), c.getTitle(),
                    c.getDescription(), c.getStartsAt(), c.getDurationMinutes(), c.getMeetingLink());
        }
    }

    public record RecordingRequest(
            @NotNull Batch batch,
            @NotBlank @Size(max = 200) String title,
            @NotBlank @Size(max = 500) @Pattern(regexp = URL_PATTERN, message = "must be a web link") String videoUrl,
            Instant recordedAt,
            @Min(1) @Max(600) Integer durationMinutes) {
    }

    public record RecordingResponse(UUID id, Batch batch, String batchName, String title, String videoUrl,
                                    Instant recordedAt, Integer durationMinutes) {
        public static RecordingResponse from(ClassRecording r) {
            return new RecordingResponse(r.getId(), r.getBatch(), r.getBatch().getDisplayName(), r.getTitle(),
                    r.getVideoUrl(), r.getRecordedAt(), r.getDurationMinutes());
        }
    }
}
