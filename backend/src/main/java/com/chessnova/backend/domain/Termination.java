package com.chessnova.backend.domain;

public enum Termination {
    CHECKMATE,
    RESIGNATION,
    TIMEOUT,
    /** Flag fell but the opponent cannot possibly checkmate, so the game is drawn. */
    TIMEOUT_VS_INSUFFICIENT_MATERIAL,
    /** A player never made a move before their clock ran out. */
    NO_SHOW,
    STALEMATE,
    THREEFOLD_REPETITION,
    FIFTY_MOVE_RULE,
    INSUFFICIENT_MATERIAL,
    AGREEMENT,
    ADMIN_DECISION
}
