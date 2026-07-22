package com.chatapp.dto;

import com.chatapp.entity.User;
import com.chatapp.entity.UserStatus;

import java.time.LocalDateTime;

public record UserDTO(
        Long id,
        String username,
        String email,
        String profilePicture,
        String bio,
        UserStatus status,
        LocalDateTime lastSeen
) {
    public static UserDTO fromEntity(User user) {
        if (user == null) return null;
        return new UserDTO(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                user.getProfilePicture(),
                user.getBio(),
                user.getStatus(),
                user.getLastSeen()
        );
    }
}
