package com.chessnova.backend.security;

import com.chessnova.backend.domain.User;
import com.chessnova.backend.repository.StudentProfileRepository;
import com.chessnova.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.userdetails.UserDetailsService;
import org.springframework.security.core.userdetails.UsernameNotFoundException;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Optional;
import java.util.UUID;

/** Loads the principal for a user id taken from a verified token. */
@Service
@RequiredArgsConstructor
public class UserDetailsServiceImpl implements UserDetailsService {
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;

    @Transactional(readOnly = true)
    public Optional<UserDetailsImpl> loadById(UUID userId) {
        return userRepository.findById(userId).map(this::toPrincipal);
    }

    /** Usernames are user ids (see {@link UserDetailsImpl#getUsername()}). */
    @Override
    @Transactional(readOnly = true)
    public UserDetailsImpl loadUserByUsername(String username) {
        try {
            return loadById(UUID.fromString(username))
                    .orElseThrow(() -> new UsernameNotFoundException("Unknown user"));
        } catch (IllegalArgumentException e) {
            throw new UsernameNotFoundException("Unknown user");
        }
    }

    public UserDetailsImpl toPrincipal(User user) {
        return UserDetailsImpl.of(user, studentProfileRepository.findByUserId(user.getId()).orElse(null));
    }
}
