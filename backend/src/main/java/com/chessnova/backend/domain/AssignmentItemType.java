package com.chessnova.backend.domain;

/**
 * What an assignment item points at. PUZZLE refs are puzzle ids in the database; the other refs are
 * ids from the frontend's built-in training data (e.g. opening line "ruy-morphy", endgame "kpk-001").
 */
public enum AssignmentItemType {
    PUZZLE,
    OPENING_LINE,
    MIDDLEGAME_POSITION,
    ENDGAME_POSITION
}
