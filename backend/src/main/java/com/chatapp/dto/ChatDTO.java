package com.chatapp.dto;

import com.chatapp.entity.Chat;

import java.util.List;

public record ChatDTO(
        Long id,
        String name,
        boolean isGroup,
        String groupIcon,
        UserDTO createdBy,
        List<ChatMemberDTO> members,
        MessageDTO latestMessage,
        long unreadCount
) {
    public static ChatDTO fromEntity(Chat chat, List<ChatMemberDTO> members, MessageDTO latestMessage, long unreadCount) {
        if (chat == null) return null;
        return new ChatDTO(
                chat.getId(),
                chat.getName(),
                chat.isGroup(),
                chat.getGroupIcon(),
                UserDTO.fromEntity(chat.getCreatedBy()),
                members,
                latestMessage,
                unreadCount
        );
    }
}
