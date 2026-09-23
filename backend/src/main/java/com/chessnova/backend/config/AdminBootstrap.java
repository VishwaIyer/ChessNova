package com.chessnova.backend.config;

import com.chessnova.backend.domain.Role;
import com.chessnova.backend.domain.User;
import com.chessnova.backend.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import lombok.extern.slf4j.Slf4j;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.Locale;

/**
 * Creates the very first admin from BOOTSTRAP_ADMIN_EMAIL / BOOTSTRAP_ADMIN_PASSWORD when no admin exists.
 * That admin must change the password on first sign-in and can then create everyone else.
 */
@Slf4j
@Component
@RequiredArgsConstructor
public class AdminBootstrap implements ApplicationRunner {
    private final UserRepository users;
    private final PasswordEncoder passwordEncoder;
    private final AppProperties properties;

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        AppProperties.BootstrapAdmin config = properties.bootstrapAdmin();
        if (users.existsByRole(Role.ADMIN)) {
            return;
        }
        if (config == null || isBlank(config.email()) || isBlank(config.password())) {
            log.warn("No admin account exists. Set BOOTSTRAP_ADMIN_EMAIL and BOOTSTRAP_ADMIN_PASSWORD to create one.");
            return;
        }
        users.save(User.builder()
                .email(config.email().trim().toLowerCase(Locale.ROOT))
                .fullName(isBlank(config.fullName()) ? "ChessNova Admin" : config.fullName())
                .passwordHash(passwordEncoder.encode(config.password()))
                .role(Role.ADMIN)
                .mustChangePassword(true)
                .active(true)
                .build());
        log.info("Created the first admin account for {}", config.email());
    }

    private static boolean isBlank(String s) {
        return s == null || s.isBlank();
    }
}
