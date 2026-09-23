package com.chessnova.backend.service.pairing;

import java.util.UUID;

/** A board for the next round. {@code black == null} means {@code white} receives a bye. */
public record Pairing(UUID white, UUID black) {
    public boolean isBye() {
        return black == null;
    }
}
