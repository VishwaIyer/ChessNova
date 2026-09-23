package com.chessnova.backend.controller.admin;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.payload.AdminPayloads.*;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Students are created here once the sales team has confirmed payment. */
@RestController
@RequestMapping("/api/v1/admin/students")
@RequiredArgsConstructor
public class AdminStudentController {
    private final AccountService accountService;

    @GetMapping
    public List<StudentResponse> list(@RequestParam(required = false) Batch batch,
                                      @RequestParam(required = false) String q) {
        return accountService.listStudents(batch, q);
    }

    @GetMapping("/{id}")
    public StudentResponse get(@PathVariable UUID id) {
        return accountService.getStudent(id);
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CreatedStudentResponse create(@Valid @RequestBody CreateStudentRequest request) {
        return accountService.createStudent(request);
    }

    @PatchMapping("/{id}")
    public StudentResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateStudentRequest request) {
        return accountService.updateStudent(id, request);
    }

    @PostMapping("/{id}/reset-password")
    public TemporaryPasswordResponse resetPassword(@PathVariable UUID id) {
        return accountService.resetStudentPassword(id);
    }

    @GetMapping("/{id}/notes")
    public List<CoachNoteResponse> notes(@PathVariable UUID id) {
        return accountService.notesFor(id, 100);
    }

    @PostMapping("/{id}/notes")
    @ResponseStatus(HttpStatus.CREATED)
    public CoachNoteResponse addNote(@PathVariable UUID id, @Valid @RequestBody CoachNoteRequest request,
                                     @AuthenticationPrincipal UserDetailsImpl admin) {
        return accountService.addNote(id, request, admin);
    }

    @DeleteMapping("/notes/{noteId}")
    public ResponseEntity<Void> deleteNote(@PathVariable UUID noteId) {
        accountService.deleteNote(noteId);
        return ResponseEntity.noContent().build();
    }
}
