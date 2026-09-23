package com.chessnova.backend.controller;

import com.chessnova.backend.payload.AuthPayloads.*;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.AuthService;
import jakarta.servlet.http.HttpServletRequest;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

/** Sign-in and the signed-in user's own account. There is no sign-up: admins create accounts. */
@RestController
@RequestMapping("/api/v1/auth")
@RequiredArgsConstructor
public class AuthController {
    private final AuthService authService;

    @PostMapping("/login")
    public LoginResponse login(@Valid @RequestBody LoginRequest request, HttpServletRequest http) {
        return authService.login(request, http.getRemoteAddr());
    }

    @GetMapping("/me")
    public MeResponse me(@AuthenticationPrincipal UserDetailsImpl user) {
        return authService.me(user);
    }

    @PostMapping("/change-password")
    public MeResponse changePassword(@AuthenticationPrincipal UserDetailsImpl user,
                                     @Valid @RequestBody ChangePasswordRequest request) {
        return authService.changePassword(user, request);
    }
}
