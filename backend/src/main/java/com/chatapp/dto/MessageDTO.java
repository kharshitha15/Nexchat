package com.chatapp.dto;

import com.chatapp.entity.Message;
import java.time.LocalDateTime;

public record MessageDTO(
        Long id,
        Long chatId,
        UserDTO sender,
        String content,
        String messageType,
        String fileUrl,
        String fileName,
        LocalDateTime timestamp,
        boolean isEdited,
        boolean isDeleted,
        Long replyToMessageId,
        String replyToMessageSenderUsername,
        String replyToMessageContent
) {
    public static MessageDTO fromEntity(Message message) {
        if (message == null) return null;

        Long replyId = null;
        String replySender = null;
        String replyContent = null;

        if (message.getReplyToMessage() != null) {
            replyId = message.getReplyToMessage().getId();
            replySender = message.getReplyToMessage().getSender().getUsername();
            replyContent = message.getReplyToMessage().isDeleted() 
                    ? "This message was deleted" 
                    : message.getReplyToMessage().getContent();
        }

        String displayedContent = message.isDeleted() ? "This message was deleted" : message.getContent();

        return new MessageDTO(
                message.getId(),
                message.getChat().getId(),
                UserDTO.fromEntity(message.getSender()),
                displayedContent,
                message.getMessageType().name(),
                message.isDeleted() ? null : message.getFileUrl(),
                message.isDeleted() ? null : message.getFileName(),
                message.getTimestamp(),
                message.isEdited(),
                message.isDeleted(),
                replyId,
                replySender,
                replyContent
        );
    }
}
