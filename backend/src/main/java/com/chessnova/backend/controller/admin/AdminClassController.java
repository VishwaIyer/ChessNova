package com.chessnova.backend.controller.admin;

import com.chessnova.backend.payload.ClassPayloads.*;
import com.chessnova.backend.service.ClassService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/admin")
@RequiredArgsConstructor
public class AdminClassController {
    private final ClassService classService;

    @GetMapping("/classes")
    public List<ClassSessionResponse> classes() {
        return classService.allSessions();
    }

    @PostMapping("/classes")
    @ResponseStatus(HttpStatus.CREATED)
    public ClassSessionResponse createClass(@Valid @RequestBody ClassSessionRequest request) {
        return classService.createSession(request);
    }

    @PutMapping("/classes/{id}")
    public ClassSessionResponse updateClass(@PathVariable UUID id, @Valid @RequestBody ClassSessionRequest request) {
        return classService.updateSession(id, request);
    }

    @DeleteMapping("/classes/{id}")
    public ResponseEntity<Void> deleteClass(@PathVariable UUID id) {
        classService.deleteSession(id);
        return ResponseEntity.noContent().build();
    }

    @GetMapping("/recordings")
    public List<RecordingResponse> recordings() {
        return classService.allRecordings();
    }

    @PostMapping("/recordings")
    @ResponseStatus(HttpStatus.CREATED)
    public RecordingResponse createRecording(@Valid @RequestBody RecordingRequest request) {
        return classService.createRecording(request);
    }

    @PutMapping("/recordings/{id}")
    public RecordingResponse updateRecording(@PathVariable UUID id, @Valid @RequestBody RecordingRequest request) {
        return classService.updateRecording(id, request);
    }

    @DeleteMapping("/recordings/{id}")
    public ResponseEntity<Void> deleteRecording(@PathVariable UUID id) {
        classService.deleteRecording(id);
        return ResponseEntity.noContent().build();
    }
}
