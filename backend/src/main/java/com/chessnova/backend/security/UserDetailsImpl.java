package com.chessnova.backend.security;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.Role;
import com.chessnova.backend.domain.StudentProfile;
import com.chessnova.backend.domain.User;
import com.chessnova.backend.exception.ApiException;
import com.fasterxml.jackson.annotation.JsonIgnore;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.List;
import java.util.Objects;
import java.util.UUID;

/**
 * The signed-in user as seen by the rest of the backend. Loaded fresh on every request, so disabling an
 * account or changing a batch takes effect immediately.
 *
 * <p>{@link #getUsername()} returns the user id (not the email) because WebSocket user destinations are
 * addressed by the principal name.
 */
public final class UserDetailsImpl implements UserDetails {
    private final UUID userId;
    private final String email;
    private final String fullName;
    private final Role role;
    private final UUID studentId;
    private final Batch batch;
    private final boolean mustChangePassword;
    private final boolean active;
    @JsonIgnore
    private final String passwordHash;

    private UserDetailsImpl(User user, StudentProfile profile) {
        this.userId = user.getId();
        this.email = user.getEmail();
        this.fullName = user.getFullName();
        this.role = user.getRole();
        this.studentId = profile == null ? null : profile.getId();
        this.batch = profile == null ? null : profile.getBatch();
        this.mustChangePassword = user.isMustChangePassword();
        this.active = user.isActive();
        this.passwordHash = user.getPasswordHash();
    }

    public static UserDetailsImpl of(User user, StudentProfile profile) {
        return new UserDetailsImpl(user, profile);
    }

    public UUID getUserId() {
        return userId;
    }

    public String getEmail() {
        return email;
    }

    public String getFullName() {
        return fullName;
    }

    public Role getRole() {
        return role;
    }

    public UUID getStudentId() {
        return studentId;
    }

    public Batch getBatch() {
        return batch;
    }

    public boolean isMustChangePassword() {
        return mustChangePassword;
    }

    public boolean isAdmin() {
        return role == Role.ADMIN;
    }

    /** The student profile id, or 403 for accounts that are not students (e.g. admins). */
    public UUID requireStudentId() {
        if (studentId == null) {
            throw ApiException.forbidden("This action is only available to students");
        }
        return studentId;
    }

    public Batch requireBatch() {
        requireStudentId();
        return batch;
    }

    @Override
    public Collection<? extends GrantedAuthority> getAuthorities() {
        return List.of(new SimpleGrantedAuthority(role.authority()));
    }

    @Override
    public String getPassword() {
        return passwordHash;
    }

    @Override
    public String getUsername() {
        return userId.toString();
    }

    @Override
    public boolean isEnabled() {
        return active;
    }

    @Override
    public boolean equals(Object o) {
        return o instanceof UserDetailsImpl other && Objects.equals(userId, other.userId);
    }

    @Override
    public int hashCode() {
        return Objects.hashCode(userId);
    }
}
