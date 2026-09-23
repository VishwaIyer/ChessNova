package com.chessnova.backend.controller;

import com.chessnova.backend.payload.ClassPayloads.ClassSessionResponse;
import com.chessnova.backend.payload.ClassPayloads.RecordingResponse;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.ClassService;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.GetMapping;
import org.springframework.web.bind.annotation.RequestMapping;
import org.springframework.web.bind.annotation.RestController;

import java.util.List;

/** The student's own batch's classes and recordings. */
@RestController
@RequestMapping("/api/v1/classes")
@RequiredArgsConstructor
public class ClassController {
    private final ClassService classService;

    @GetMapping
    public List<ClassSessionResponse> schedule(@AuthenticationPrincipal UserDetailsImpl user) {
        return classService.scheduleFor(user.requireBatch());
    }

    @GetMapping("/recordings")
    public List<RecordingResponse> recordings(@AuthenticationPrincipal UserDetailsImpl user) {
        return classService.recordingsFor(user.requireBatch());
    }
}
