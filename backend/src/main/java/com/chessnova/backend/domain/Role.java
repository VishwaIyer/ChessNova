package com.chessnova.backend.domain;

public enum Role {
    ADMIN,
    STUDENT;

    public String authority() {
        return "ROLE_" + name();
    }
}
