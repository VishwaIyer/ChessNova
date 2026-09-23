package com.chessnova.backend.domain;

/** The paid programme a student belongs to. A student is in exactly one batch. */
public enum Batch {
    ROAD_TO_FIDE_RATED("Road to FIDE Rated Player"),
    ROAD_TO_TITLED("Road to Titled Player");

    private final String displayName;

    Batch(String displayName) {
        this.displayName = displayName;
    }

    public String getDisplayName() {
        return displayName;
    }
}
