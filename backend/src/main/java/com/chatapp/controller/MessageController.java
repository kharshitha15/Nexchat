package com.chatapp.controller;

import com.chatapp.config.UserPrincipal;
import com.chatapp.dto.MessageDTO;
import com.chatapp.entity.MessageType;
import com.chatapp.service.MessageService;
import org.springframework.data.domain.Page;
import org.springframework.data.domain.PageRequest;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.HashMap;
import java.util.Map;

@RestController
@RequestMapping("/api/chats")
public class MessageController {

    private final MessageService messageService;
    private final SimpMessagingTemplate messagingTemplate;

    public MessageController(MessageService messageService, SimpMessagingTemplate messagingTemplate) {
        this.messageService = messageService;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping("/{chatId}/messages")
    public ResponseEntity<Page<MessageDTO>> getChatMessages(
            @PathVariable Long chatId,
            @RequestParam(value = "page", defaultValue = "0") int page,
            @RequestParam(value = "size", defaultValue = "20") int size,
            @AuthenticationPrincipal UserPrincipal principal) {
        Page<MessageDTO> messages = messageService.getChatMessages(
                chatId,
                principal.getId(),
                PageRequest.of(page, size)
        );
        return ResponseEntity.ok(messages);
    }

    @PostMapping(value = "/{chatId}/messages", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<MessageDTO> sendMessage(
            @PathVariable Long chatId,
            @RequestParam(value = "content", required = false) String content,
            @RequestParam(value = "messageType", defaultValue = "TEXT") MessageType messageType,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @RequestParam(value = "replyToMessageId", required = false) Long replyToMessageId,
            @AuthenticationPrincipal UserPrincipal principal) {
        
        MessageDTO messageDTO = messageService.sendMessage(
                chatId,
                principal.getId(),
                content,
                messageType,
                file,
                replyToMessageId
        );

        // Broadcast message in real-time to WebSocket subscribers of this chat
        messagingTemplate.convertAndSend("/topic/chat/" + chatId, messageDTO);
        
        // Also broadcast to users in private queues to show notification badge in other chats
        // WebSocket client subscribes to /user/queue/notifications
        // This notifies them about a new message event
        Map<String, Object> wsNotification = new HashMap<>();
        wsNotification.put("type", "NEW_MESSAGE");
        wsNotification.put("chatId", chatId);
        wsNotification.put("message", messageDTO);
        messagingTemplate.convertAndSend("/topic/chat/" + chatId + "/notifications", wsNotification);

        return ResponseEntity.ok(messageDTO);
    }

    @PutMapping("/messages/{messageId}")
    public ResponseEntity<MessageDTO> editMessage(
            @PathVariable Long messageId,
            @RequestParam("content") String content,
            @AuthenticationPrincipal UserPrincipal principal) {
        MessageDTO messageDTO = messageService.editMessage(messageId, principal.getId(), content);

        // Broadcast edit to WebSocket subscribers
        messagingTemplate.convertAndSend("/topic/chat/" + messageDTO.chatId() + "/edit", messageDTO);

        return ResponseEntity.ok(messageDTO);
    }

    @DeleteMapping("/messages/{messageId}")
    public ResponseEntity<MessageDTO> deleteMessage(
            @PathVariable Long messageId,
            @AuthenticationPrincipal UserPrincipal principal) {
        MessageDTO messageDTO = messageService.deleteMessage(messageId, principal.getId());

        // Broadcast delete event to WebSocket subscribers
        messagingTemplate.convertAndSend("/topic/chat/" + messageDTO.chatId() + "/delete", messageDTO);

        return ResponseEntity.ok(messageDTO);
    }

    @PostMapping("/{chatId}/read")
    public ResponseEntity<Map<String, Object>> markMessagesAsRead(
            @PathVariable Long chatId,
            @AuthenticationPrincipal UserPrincipal principal) {
        messageService.markMessagesAsRead(chatId, principal.getId());

        // Broadcast read receipt event to WebSocket subscribers
        Map<String, Object> readReceipt = new HashMap<>();
        readReceipt.put("chatId", chatId);
        readReceipt.put("userId", principal.getId());
        readReceipt.put("username", principal.getUsername());
        readReceipt.put("status", "READ");

        messagingTemplate.convertAndSend("/topic/chat/" + chatId + "/read", readReceipt);

        Map<String, Object> response = new HashMap<>();
        response.put("success", true);
        response.put("message", "Messages marked as read");
        return ResponseEntity.ok(response);
    }
}
