package com.chessnova.backend.payload;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.Role;
import com.chessnova.backend.domain.StudentProfile;
import com.chessnova.backend.domain.User;
import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;

import java.time.Instant;
import java.util.UUID;

public final class AuthPayloads {
    private AuthPayloads() {
    }

    public record LoginRequest(@NotBlank @Email String email, @NotBlank String password) {
    }

    public record ChangePasswordRequest(
            @NotBlank String currentPassword,
            @NotBlank @Size(min = 10, max = 100, message = "must be between 10 and 100 characters") String newPassword) {
    }

    public record StudentInfo(UUID id, Batch batch, String batchName, int clubRating, int puzzleRating) {
        public static StudentInfo from(StudentProfile p) {
            return p == null ? null
                    : new StudentInfo(p.getId(), p.getBatch(), p.getBatch().getDisplayName(), p.getClubRating(), p.getPuzzleRating());
        }
    }

    public record MeResponse(UUID id, String email, String fullName, Role role, boolean mustChangePassword,
                             StudentInfo student) {
        public static MeResponse from(User user, StudentProfile profile) {
            return new MeResponse(user.getId(), user.getEmail(), user.getFullName(), user.getRole(),
                    user.isMustChangePassword(), StudentInfo.from(profile));
        }
    }

    public record LoginResponse(String token, Instant expiresAt, MeResponse user) {
    }

    public record MessageResponse(String message) {
    }
}
