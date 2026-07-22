package com.chatapp.dto;

public record AuthResponse(
        String token,
        UserDTO user
) {}
