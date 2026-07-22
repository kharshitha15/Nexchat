package com.chatapp.service;

import com.chatapp.dto.MessageDTO;
import com.chatapp.entity.*;
import com.chatapp.exception.BadRequestException;
import com.chatapp.exception.ResourceNotFoundException;
import com.chatapp.exception.UnauthorizedException;
import com.chatapp.repository.*;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.Pageable;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@Service
public class MessageService {

    private final MessageRepository messageRepository;
    private final MessageStatusRepository messageStatusRepository;
    private final ChatRepository chatRepository;
    private final ChatMemberRepository chatMemberRepository;
    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    public MessageService(MessageRepository messageRepository, MessageStatusRepository messageStatusRepository,
                          ChatRepository chatRepository, ChatMemberRepository chatMemberRepository,
                          UserRepository userRepository, FileStorageService fileStorageService) {
        this.messageRepository = messageRepository;
        this.messageStatusRepository = messageStatusRepository;
        this.chatRepository = chatRepository;
        this.chatMemberRepository = chatMemberRepository;
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public Message findById(Long id) {
        return messageRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Message not found with id: " + id));
    }

    @Transactional(readOnly = true)
    public Page<MessageDTO> getChatMessages(Long chatId, Long userId, Pageable pageable) {
        // Ensure user is in chat
        if (!chatMemberRepository.existsByChatIdAndUserId(chatId, userId)) {
            throw new UnauthorizedException("You are not authorized to view messages in this conversation");
        }

        Page<Message> messages = messageRepository.findByChatIdOrderByTimestampDesc(chatId, pageable);
        return messages.map(MessageDTO::fromEntity);
    }

    @Transactional
    public MessageDTO sendMessage(Long chatId, Long senderId, String content, MessageType messageType,
                                  MultipartFile file, Long replyToMessageId) {
        // Ensure sender is in chat
        if (!chatMemberRepository.existsByChatIdAndUserId(chatId, senderId)) {
            throw new UnauthorizedException("You cannot send messages to this conversation");
        }

        Chat chat = chatRepository.findById(chatId)
                .orElseThrow(() -> new ResourceNotFoundException("Chat not found"));
        User sender = userRepository.findById(senderId)
                .orElseThrow(() -> new ResourceNotFoundException("Sender not found"));

        Message message = new Message();
        message.setChat(chat);
        message.setSender(sender);
        message.setMessageType(messageType);
        message.setContent(content);

        // Handle attachment upload
        if (file != null && !file.isEmpty()) {
            String fileUrl = fileStorageService.storeFile(file);
            message.setFileUrl(fileUrl);
            message.setFileName(file.getOriginalFilename());
            if (messageType == MessageType.TEXT) {
                // Infer type from content/extension
                if (file.getContentType() != null && file.getContentType().startsWith("image/")) {
                    message.setMessageType(MessageType.IMAGE);
                } else if (file.getOriginalFilename().toLowerCase().endsWith(".pdf")) {
                    message.setMessageType(MessageType.PDF);
                } else {
                    message.setMessageType(MessageType.FILE);
                }
            }
        }

        // Handle reply threading
        if (replyToMessageId != null) {
            Message parentMessage = findById(replyToMessageId);
            message.setReplyToMessage(parentMessage);
        }

        Message savedMessage = messageRepository.save(message);

        // Create MessageStatus entries for all other members (recipient statuses initialized to SENT)
        List<ChatMember> members = chatMemberRepository.findByChatId(chatId);
        for (ChatMember member : members) {
            if (!member.getUser().getId().equals(senderId)) {
                MessageStatus status = new MessageStatus(savedMessage, member.getUser(), MessageStatusType.SENT);
                messageStatusRepository.save(status);
            }
        }

        return MessageDTO.fromEntity(savedMessage);
    }

    @Transactional
    public MessageDTO editMessage(Long messageId, Long userId, String newContent) {
        Message message = findById(messageId);
        
        if (!message.getSender().getId().equals(userId)) {
            throw new UnauthorizedException("You are not allowed to edit this message");
        }

        if (message.isDeleted()) {
            throw new BadRequestException("Cannot edit a deleted message");
        }

        if (message.getMessageType() != MessageType.TEXT) {
            throw new BadRequestException("Only text messages can be edited");
        }

        if (newContent == null || newContent.trim().isEmpty()) {
            throw new BadRequestException("Message content cannot be empty");
        }

        message.setContent(newContent.trim());
        message.setEdited(true);
        Message updatedMessage = messageRepository.save(message);

        return MessageDTO.fromEntity(updatedMessage);
    }

    @Transactional
    public MessageDTO deleteMessage(Long messageId, Long userId) {
        Message message = findById(messageId);

        if (!message.getSender().getId().equals(userId)) {
            throw new UnauthorizedException("You are not allowed to delete this message");
        }

        if (message.isDeleted()) {
            return MessageDTO.fromEntity(message);
        }

        // Redact contents and attachments to preserve privacy
        message.setDeleted(true);
        message.setContent(null);
        message.setFileUrl(null);
        message.setFileName(null);
        
        Message updatedMessage = messageRepository.save(message);

        return MessageDTO.fromEntity(updatedMessage);
    }

    @Transactional
    public void markMessagesAsRead(Long chatId, Long userId) {
        List<MessageStatus> unreadStatuses = messageStatusRepository.findUnreadStatusesForUserInChat(chatId, userId);
        for (MessageStatus status : unreadStatuses) {
            status.setStatus(MessageStatusType.READ);
        }
        messageStatusRepository.saveAll(unreadStatuses);
    }
}
