package com.chessnova.backend.payload;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.CoachNote;
import com.chessnova.backend.domain.StudentProfile;
import com.chessnova.backend.domain.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

/** Student and staff account management (admin only). */
public final class AdminPayloads {
    private AdminPayloads() {
    }

    public record CreateStudentRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 254) String email,
            @NotNull Batch batch) {
    }

    /** Only the fields that are present are changed. */
    public record UpdateStudentRequest(@Size(min = 1, max = 120) String fullName, Batch batch, Boolean active) {
    }

    public record StudentResponse(
            UUID id, UUID userId, String fullName, String email, Batch batch, String batchName,
            int clubRating, int puzzleRating, int gamesPlayed, int wins, int losses, int draws,
            boolean active, boolean mustChangePassword, Instant createdAt, Instant lastLoginAt) {

        public static StudentResponse from(StudentProfile p) {
            User u = p.getUser();
            return new StudentResponse(p.getId(), u.getId(), u.getFullName(), u.getEmail(), p.getBatch(),
                    p.getBatch().getDisplayName(), p.getClubRating(), p.getPuzzleRating(), p.getGamesPlayed(),
                    p.getWins(), p.getLosses(), p.getDraws(), u.isActive(), u.isMustChangePassword(),
                    u.getCreatedAt(), u.getLastLoginAt());
        }
    }

    /** The temporary password is shown to the admin once, to pass on to the person by hand. */
    public record CreatedStudentResponse(StudentResponse student, String temporaryPassword) {
    }

    public record TemporaryPasswordResponse(String email, String temporaryPassword) {
    }

    public record CreateAdminRequest(
            @NotBlank @Size(max = 120) String fullName,
            @NotBlank @Email @Size(max = 254) String email) {
    }

    public record UpdateAdminRequest(@NotNull Boolean active) {
    }

    public record AdminUserResponse(UUID id, String fullName, String email, boolean active,
                                    Instant createdAt, Instant lastLoginAt) {
        public static AdminUserResponse from(User u) {
            return new AdminUserResponse(u.getId(), u.getFullName(), u.getEmail(), u.isActive(),
                    u.getCreatedAt(), u.getLastLoginAt());
        }
    }

    public record CreatedAdminResponse(AdminUserResponse admin, String temporaryPassword) {
    }

    public record CoachNoteRequest(@NotBlank @Size(max = 4000) String content) {
    }

    public record CoachNoteResponse(UUID id, String content, String authorName, Instant createdAt) {
        public static CoachNoteResponse from(CoachNote n) {
            return new CoachNoteResponse(n.getId(), n.getContent(),
                    n.getAuthor() == null ? "ChessNova" : n.getAuthor().getFullName(), n.getCreatedAt());
        }
    }
}
