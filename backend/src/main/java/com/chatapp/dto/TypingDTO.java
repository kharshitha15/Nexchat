package com.chatapp.dto;

public record TypingDTO(
        Long chatId,
        String username,
        boolean isTyping
) {}
