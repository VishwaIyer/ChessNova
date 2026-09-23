package com.chessnova.backend.domain;

public enum PlayerColor {
    WHITE,
    BLACK;

    public PlayerColor opposite() {
        return this == WHITE ? BLACK : WHITE;
    }
}
