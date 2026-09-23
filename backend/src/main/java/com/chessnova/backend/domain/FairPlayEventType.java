package com.chessnova.backend.domain;

public enum FairPlayEventType {
    /** The player left the game tab or window during their game; carries how long they were away. */
    FOCUS_LOST,
    /** The same game was opened in a second tab or window. */
    SECOND_TAB
}
