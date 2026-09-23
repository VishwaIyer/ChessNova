package com.chessnova.backend.controller;

import com.chessnova.backend.payload.AdminPayloads.*;
import com.chessnova.backend.security.UserDetailsImpl;
import com.chessnova.backend.service.AccountService;
import jakarta.validation.Valid;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

/** Staff accounts (admins). Only admins can reach /api/v1/admin/**. */
@RestController
@RequestMapping("/api/v1/admin/users")
@RequiredArgsConstructor
public class UserController {
    private final AccountService accountService;

    @GetMapping
    public List<AdminUserResponse> list() {
        return accountService.listAdmins();
    }

    @PostMapping
    @ResponseStatus(HttpStatus.CREATED)
    public CreatedAdminResponse create(@Valid @RequestBody CreateAdminRequest request) {
        return accountService.createAdmin(request);
    }

    @PatchMapping("/{id}")
    public AdminUserResponse update(@PathVariable UUID id, @Valid @RequestBody UpdateAdminRequest request,
                                    @AuthenticationPrincipal UserDetailsImpl admin) {
        return accountService.setAdminActive(id, request.active(), admin);
    }

    @PostMapping("/{id}/reset-password")
    public TemporaryPasswordResponse resetPassword(@PathVariable UUID id) {
        return accountService.resetAdminPassword(id);
    }
}
