package com.chatapp.dto;

import com.chatapp.entity.ChatMember;

import java.time.LocalDateTime;

public record ChatMemberDTO(
        UserDTO user,
        String role,
        LocalDateTime joinedAt
) {
    public static ChatMemberDTO fromEntity(ChatMember member) {
        if (member == null) return null;
        return new ChatMemberDTO(
                UserDTO.fromEntity(member.getUser()),
                member.getRole().name(),
                member.getJoinedAt()
        );
    }
}
