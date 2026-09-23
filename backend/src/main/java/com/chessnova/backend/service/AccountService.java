package com.chessnova.backend.service;

import com.chessnova.backend.domain.*;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.AdminPayloads.*;
import com.chessnova.backend.repository.CoachNoteRepository;
import com.chessnova.backend.repository.StudentProfileRepository;
import com.chessnova.backend.repository.UserRepository;
import com.chessnova.backend.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.data.domain.PageRequest;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.List;
import java.util.Locale;
import java.util.UUID;

/**
 * Accounts are created by admins after the sales team confirms payment; there is no public sign-up.
 * New accounts get a temporary password that the admin passes on by hand and the user must change.
 */
@Service
@RequiredArgsConstructor
public class AccountService {
    private final UserRepository users;
    private final StudentProfileRepository students;
    private final CoachNoteRepository coachNotes;
    private final PasswordEncoder passwordEncoder;
    private final PasswordGenerator passwordGenerator;

    // ----- students ---------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<StudentResponse> listStudents(Batch batch, String query) {
        String q = query == null ? "" : query.trim().toLowerCase(Locale.ROOT);
        return students.search(q).stream()
                .filter(s -> batch == null || s.getBatch() == batch)
                .map(StudentResponse::from)
                .toList();
    }

    @Transactional(readOnly = true)
    public StudentResponse getStudent(UUID studentId) {
        return StudentResponse.from(loadStudent(studentId));
    }

    @Transactional
    public CreatedStudentResponse createStudent(CreateStudentRequest request) {
        String password = passwordGenerator.temporaryPassword();
        User user = users.save(newUser(request.fullName(), request.email(), Role.STUDENT, password));
        StudentProfile profile = students.save(StudentProfile.builder().user(user).batch(request.batch()).build());
        return new CreatedStudentResponse(StudentResponse.from(profile), password);
    }

    @Transactional
    public StudentResponse updateStudent(UUID studentId, UpdateStudentRequest request) {
        StudentProfile profile = loadStudent(studentId);
        if (request.fullName() != null) {
            profile.getUser().setFullName(request.fullName().trim());
        }
        if (request.batch() != null) {
            profile.setBatch(request.batch());
        }
        if (request.active() != null) {
            profile.getUser().setActive(request.active());
        }
        return StudentResponse.from(profile);
    }

    @Transactional
    public TemporaryPasswordResponse resetStudentPassword(UUID studentId) {
        return resetPassword(loadStudent(studentId).getUser());
    }

    // ----- staff (admins) ---------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<AdminUserResponse> listAdmins() {
        return users.findByRoleOrderByFullNameAsc(Role.ADMIN).stream().map(AdminUserResponse::from).toList();
    }

    @Transactional
    public CreatedAdminResponse createAdmin(CreateAdminRequest request) {
        String password = passwordGenerator.temporaryPassword();
        User admin = users.save(newUser(request.fullName(), request.email(), Role.ADMIN, password));
        return new CreatedAdminResponse(AdminUserResponse.from(admin), password);
    }

    @Transactional
    public AdminUserResponse setAdminActive(UUID userId, boolean active, UserDetailsImpl actingAdmin) {
        User admin = users.findById(userId).filter(u -> u.getRole() == Role.ADMIN)
                .orElseThrow(() -> ApiException.notFound("Admin"));
        if (!active && admin.getId().equals(actingAdmin.getUserId())) {
            throw ApiException.badRequest("CANNOT_DISABLE_SELF", "You cannot disable your own account");
        }
        admin.setActive(active);
        return AdminUserResponse.from(admin);
    }

    @Transactional
    public TemporaryPasswordResponse resetAdminPassword(UUID userId) {
        User admin = users.findById(userId).filter(u -> u.getRole() == Role.ADMIN)
                .orElseThrow(() -> ApiException.notFound("Admin"));
        return resetPassword(admin);
    }

    // ----- coach notes ------------------------------------------------------------------------------

    @Transactional(readOnly = true)
    public List<CoachNoteResponse> notesFor(UUID studentId, int limit) {
        return coachNotes.findByStudent(studentId, PageRequest.of(0, limit)).stream()
                .map(CoachNoteResponse::from).toList();
    }

    @Transactional
    public CoachNoteResponse addNote(UUID studentId, CoachNoteRequest request, UserDetailsImpl admin) {
        CoachNote note = coachNotes.save(CoachNote.builder()
                .student(loadStudent(studentId))
                .author(users.getReferenceById(admin.getUserId()))
                .content(request.content().trim())
                .build());
        return new CoachNoteResponse(note.getId(), note.getContent(), admin.getFullName(), note.getCreatedAt());
    }

    @Transactional
    public void deleteNote(UUID noteId) {
        coachNotes.deleteById(noteId);
    }

    // ----- internals --------------------------------------------------------------------------------

    private User newUser(String fullName, String email, Role role, String password) {
        String normalized = email.trim().toLowerCase(Locale.ROOT);
        if (users.existsByEmailIgnoreCase(normalized)) {
            throw ApiException.conflict("EMAIL_TAKEN", "An account with this email already exists");
        }
        return User.builder()
                .fullName(fullName.trim())
                .email(normalized)
                .role(role)
                .passwordHash(passwordEncoder.encode(password))
                .mustChangePassword(true)
                .active(true)
                .build();
    }

    private TemporaryPasswordResponse resetPassword(User user) {
        String password = passwordGenerator.temporaryPassword();
        user.setPasswordHash(passwordEncoder.encode(password));
        user.setMustChangePassword(true);
        return new TemporaryPasswordResponse(user.getEmail(), password);
    }

    private StudentProfile loadStudent(UUID studentId) {
        return students.findWithUserById(studentId).orElseThrow(() -> ApiException.notFound("Student"));
    }
}
