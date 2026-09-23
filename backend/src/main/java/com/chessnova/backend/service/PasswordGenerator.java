package com.chessnova.backend.service;

import org.springframework.stereotype.Component;

import java.security.SecureRandom;

/**
 * Temporary passwords that an admin reads out or pastes to a student, e.g. "Kp7m-Xw3r-Tz9q". Letters and
 * digits that are easy to confuse (0/O, 1/l/I) are left out; 12 random characters give about 68 bits.
 */
@Component
public class PasswordGenerator {
    private static final String ALPHABET = "ABCDEFGHJKLMNPQRSTUVWXYZabcdefghijkmnpqrstuvwxyz23456789";
    private final SecureRandom random = new SecureRandom();

    public String temporaryPassword() {
        StringBuilder sb = new StringBuilder(14);
        for (int group = 0; group < 3; group++) {
            if (group > 0) {
                sb.append('-');
            }
            for (int i = 0; i < 4; i++) {
                sb.append(ALPHABET.charAt(random.nextInt(ALPHABET.length())));
            }
        }
        return sb.toString();
    }
}
