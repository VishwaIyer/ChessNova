package com.chessnova.backend.config;

import com.chessnova.backend.domain.Batch;
import com.chessnova.backend.domain.Game;
import com.chessnova.backend.repository.GameRepository;
import com.chessnova.backend.security.JwtUtils;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.security.UserDetailsServiceImpl;
import org.springframework.context.annotation.Lazy;
import org.springframework.messaging.Message;
import org.springframework.messaging.MessageChannel;
import org.springframework.messaging.MessageDeliveryException;
import org.springframework.messaging.simp.stomp.StompCommand;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.messaging.support.ChannelInterceptor;
import org.springframework.messaging.support.MessageHeaderAccessor;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

/**
 * Security for WebSocket traffic: CONNECT must carry a valid token, and each SUBSCRIBE is checked so that
 * players only receive their own games and students only their own batch's chat.
 */
@Component
public class WebSocketAuthInterceptor implements ChannelInterceptor {
    private final JwtUtils jwtUtils;
    private final UserDetailsServiceImpl userDetailsService;
    private final GameRepository games;

    public WebSocketAuthInterceptor(JwtUtils jwtUtils, UserDetailsServiceImpl userDetailsService,
                                    @Lazy GameRepository games) {
        this.jwtUtils = jwtUtils;
        this.userDetailsService = userDetailsService;
        this.games = games;
    }

    @Override
    @Transactional(readOnly = true)
    public Message<?> preSend(Message<?> message, MessageChannel channel) {
        StompHeaderAccessor accessor = MessageHeaderAccessor.getAccessor(message, StompHeaderAccessor.class);
        if (accessor == null || accessor.getCommand() == null) {
            return message;
        }
        if (accessor.getCommand() == StompCommand.CONNECT) {
            String header = accessor.getFirstNativeHeader("Authorization");
            String token = header != null && header.startsWith("Bearer ") ? header.substring(7) : null;
            UserDetailsImpl user = token == null ? null : jwtUtils.verify(token)
                    .flatMap(userDetailsService::loadById)
                    .filter(UserDetailsImpl::isEnabled)
                    .filter(u -> !u.isMustChangePassword())
                    .orElse(null);
            if (user == null) {
                throw new MessageDeliveryException("Unauthorized");
            }
            accessor.setUser(new UsernamePasswordAuthenticationToken(user, null, user.getAuthorities()));
        } else if (accessor.getCommand() == StompCommand.SUBSCRIBE) {
            UserDetailsImpl user = principal(accessor);
            if (user == null || !maySubscribe(user, accessor.getDestination())) {
                throw new MessageDeliveryException("Forbidden");
            }
        } else if (accessor.getCommand() == StompCommand.SEND) {
            throw new MessageDeliveryException("Send commands through the REST API");
        }
        return message;
    }

    private boolean maySubscribe(UserDetailsImpl user, String destination) {
        if (destination == null) {
            return false;
        }
        if (destination.startsWith("/user/queue/")) {
            return true;
        }
        if (destination.startsWith("/topic/tournaments/")) {
            return true;
        }
        if (destination.startsWith("/topic/chat/")) {
            String batch = destination.substring("/topic/chat/".length());
            return user.isAdmin() || (user.getBatch() != null && user.getBatch() == parseBatch(batch));
        }
        if (destination.startsWith("/topic/games/")) {
            UUID gameId = parseUuid(destination.substring("/topic/games/".length()));
            if (gameId == null) {
                return false;
            }
            if (user.isAdmin()) {
                return true;
            }
            Game game = games.findDetailedById(gameId).orElse(null);
            return game != null && game.colorOf(user.getStudentId()) != null;
        }
        return false;
    }

    private static UserDetailsImpl principal(StompHeaderAccessor accessor) {
        if (accessor.getUser() instanceof UsernamePasswordAuthenticationToken auth
                && auth.getPrincipal() instanceof UserDetailsImpl user) {
            return user;
        }
        return null;
    }

    private static Batch parseBatch(String value) {
        try {
            return Batch.valueOf(value);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }

    private static UUID parseUuid(String value) {
        try {
            return UUID.fromString(value);
        } catch (IllegalArgumentException e) {
            return null;
        }
    }
}
