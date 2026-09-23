package com.chessnova.backend.service;

import com.chessnova.backend.domain.StudentProfile;
import com.chessnova.backend.domain.User;
import com.chessnova.backend.exception.ApiException;
import com.chessnova.backend.payload.AuthPayloads.*;
import com.chessnova.backend.repository.StudentProfileRepository;
import com.chessnova.backend.repository.UserRepository;
import com.chessnova.backend.security.JwtUtils;
import com.chessnova.backend.security.LoginRateLimiter;
import com.chessnova.backend.security.UserDetailsImpl;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.Clock;
import java.util.Locale;

@Service
@RequiredArgsConstructor
public class AuthService {
    /** Compared against when the email is unknown, so both cases take the same time (no account probing). */
    private static final String DUMMY_HASH = "$2a$10$7EqJtq98hPqEX7fNZaFWoOhi5BWX4Z3TEQ5b/2i5KQ1rZK1gXtqAy";

    private final UserRepository users;
    private final StudentProfileRepository students;
    private final PasswordEncoder passwordEncoder;
    private final JwtUtils jwtUtils;
    private final LoginRateLimiter rateLimiter;
    private final Clock clock;

    @Transactional
    public LoginResponse login(LoginRequest request, String ip) {
        String email = request.email().trim().toLowerCase(Locale.ROOT);
        rateLimiter.checkAllowed(email, ip);
        User user = users.findByEmailIgnoreCase(email).orElse(null);
        boolean passwordOk = passwordEncoder.matches(request.password(), user == null ? DUMMY_HASH : user.getPasswordHash());
        if (user == null || !passwordOk) {
            rateLimiter.recordFailure(email, ip);
            throw new ApiException(HttpStatus.UNAUTHORIZED, "INVALID_CREDENTIALS", "Email or password is incorrect");
        }
        if (!user.isActive()) {
            throw new ApiException(HttpStatus.FORBIDDEN, "ACCOUNT_DISABLED",
                    "This account is disabled. Please contact the academy.");
        }
        rateLimiter.recordSuccess(email);
        user.setLastLoginAt(clock.instant());
        JwtUtils.IssuedToken token = jwtUtils.issue(user.getId());
        return new LoginResponse(token.token(), token.expiresAt(), me(user));
    }

    @Transactional(readOnly = true)
    public MeResponse me(UserDetailsImpl principal) {
        return me(users.findById(principal.getUserId()).orElseThrow(() -> ApiException.notFound("User")));
    }

    @Transactional
    public MeResponse changePassword(UserDetailsImpl principal, ChangePasswordRequest request) {
        User user = users.findById(principal.getUserId()).orElseThrow(() -> ApiException.notFound("User"));
        if (!passwordEncoder.matches(request.currentPassword(), user.getPasswordHash())) {
            throw ApiException.badRequest("WRONG_PASSWORD", "Your current password is incorrect");
        }
        if (request.newPassword().equals(request.currentPassword())) {
            throw ApiException.badRequest("SAME_PASSWORD", "Choose a password different from the current one");
        }
        if (request.newPassword().equalsIgnoreCase(user.getEmail())) {
            throw ApiException.badRequest("WEAK_PASSWORD", "Your password cannot be your email address");
        }
        user.setPasswordHash(passwordEncoder.encode(request.newPassword()));
        user.setMustChangePassword(false);
        return me(user);
    }

    private MeResponse me(User user) {
        StudentProfile profile = students.findByUserId(user.getId()).orElse(null);
        return MeResponse.from(user, profile);
    }
}
