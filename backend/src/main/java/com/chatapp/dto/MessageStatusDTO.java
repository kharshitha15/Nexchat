package com.chatapp.dto;

import com.chatapp.entity.MessageStatus;

import java.time.LocalDateTime;

public record MessageStatusDTO(
        String username,
        String status,
        LocalDateTime updatedAt
) {
    public static MessageStatusDTO fromEntity(MessageStatus status) {
        if (status == null) return null;
        return new MessageStatusDTO(
                status.getUser().getUsername(),
                status.getStatus().name(),
                status.getUpdatedAt()
        );
    }
}
