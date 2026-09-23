package com.chessnova.backend.service;

import com.chessnova.backend.domain.TrainingArea;
import com.chessnova.backend.domain.TrainingProgress;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.DashboardPayloads.TrainingProgressResponse;
import com.chessnova.backend.repository.StudentProfileRepository;
import com.chessnova.backend.repository.TrainingProgressRepository;
import com.fasterxml.jackson.core.JsonProcessingException;
import com.fasterxml.jackson.databind.JsonNode;
import com.fasterxml.jackson.databind.ObjectMapper;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/** Saves trainer progress on the server so it follows the student across devices. */
@Service
@RequiredArgsConstructor
public class TrainingProgressService {
    static final int MAX_BYTES = 256 * 1024;

    private final TrainingProgressRepository progress;
    private final StudentProfileRepository students;
    private final ObjectMapper objectMapper;

    @Transactional(readOnly = true)
    public TrainingProgressResponse get(UUID studentId, TrainingArea area) {
        return progress.findByStudentIdAndArea(studentId, area)
                .map(this::toResponse)
                .orElse(new TrainingProgressResponse(area, objectMapper.createObjectNode(), null));
    }

    @Transactional
    public TrainingProgressResponse save(UUID studentId, TrainingArea area, JsonNode data) {
        if (data == null || !data.isObject()) {
            throw ApiException.badRequest("INVALID_PROGRESS", "Progress must be a JSON object");
        }
        String json = data.toString();
        if (json.length() > MAX_BYTES) {
            throw ApiException.badRequest("PROGRESS_TOO_LARGE", "Progress data is too large");
        }
        TrainingProgress row = progress.findByStudentIdAndArea(studentId, area)
                .orElseGet(() -> TrainingProgress.builder()
                        .student(students.getReferenceById(studentId))
                        .area(area)
                        .build());
        row.setData(json);
        return toResponse(progress.saveAndFlush(row));
    }

    private TrainingProgressResponse toResponse(TrainingProgress row) {
        try {
            return new TrainingProgressResponse(row.getArea(), objectMapper.readTree(row.getData()), row.getUpdatedAt());
        } catch (JsonProcessingException e) {
            throw new IllegalStateException("Stored progress is not valid JSON", e);
        }
    }
}
