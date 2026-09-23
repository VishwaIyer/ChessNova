package com.chessnova.backend.security;

import com.chessnova.backend.exception.ApiException;
import org.springframework.http.HttpStatus;
import org.springframework.stereotype.Component;

import java.time.Clock;
import java.time.Duration;
import java.time.Instant;
import java.util.Locale;
import java.util.Map;
import java.util.concurrent.ConcurrentHashMap;

/**
 * Slows down password guessing: after too many failed sign-ins for an email address (or from one IP
 * address) within a window, further attempts are refused until the window passes. Kept in memory, which is
 * fine for a single server; move to Redis if the backend is ever scaled to several instances.
 */
@Component
public class LoginRateLimiter {
    static final int MAX_FAILURES_PER_EMAIL = 8;
    static final int MAX_FAILURES_PER_IP = 40;
    static final Duration WINDOW = Duration.ofMinutes(15);

    private final Map<String, Window> failures = new ConcurrentHashMap<>();
    private final Clock clock;

    public LoginRateLimiter(Clock clock) {
        this.clock = clock;
    }

    public void checkAllowed(String email, String ip) {
        Instant now = clock.instant();
        if (count(emailKey(email), now) >= MAX_FAILURES_PER_EMAIL || count(ipKey(ip), now) >= MAX_FAILURES_PER_IP) {
            throw new ApiException(HttpStatus.TOO_MANY_REQUESTS, "TOO_MANY_ATTEMPTS",
                    "Too many failed sign-in attempts. Please wait 15 minutes and try again.");
        }
    }

    public void recordFailure(String email, String ip) {
        Instant now = clock.instant();
        increment(emailKey(email), now);
        increment(ipKey(ip), now);
        if (failures.size() > 10_000) {
            failures.values().removeIf(w -> w.expired(now));
        }
    }

    public void recordSuccess(String email) {
        failures.remove(emailKey(email));
    }

    private int count(String key, Instant now) {
        Window w = failures.get(key);
        return w == null || w.expired(now) ? 0 : w.count;
    }

    private void increment(String key, Instant now) {
        failures.compute(key, (k, w) -> w == null || w.expired(now) ? new Window(now, 1) : new Window(w.start, w.count + 1));
    }

    private static String emailKey(String email) {
        return "e:" + (email == null ? "" : email.trim().toLowerCase(Locale.ROOT));
    }

    private static String ipKey(String ip) {
        return "i:" + ip;
    }

    private record Window(Instant start, int count) {
        boolean expired(Instant now) {
            return start.plus(WINDOW).isBefore(now);
        }
    }
}
