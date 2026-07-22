package com.chatapp.controller;

import com.chatapp.config.UserPrincipal;
import com.chatapp.dto.ChatDTO;
import com.chatapp.service.ChatService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/chats")
public class ChatController {

    private final ChatService chatService;

    public ChatController(ChatService chatService) {
        this.chatService = chatService;
    }

    @GetMapping
    public ResponseEntity<List<ChatDTO>> getUserChats(@AuthenticationPrincipal UserPrincipal principal) {
        List<ChatDTO> chats = chatService.getUserChats(principal.getId());
        return ResponseEntity.ok(chats);
    }

    @GetMapping("/{chatId}")
    public ResponseEntity<ChatDTO> getChatById(
            @PathVariable Long chatId,
            @AuthenticationPrincipal UserPrincipal principal) {
        ChatDTO chat = chatService.getChatById(chatId, principal.getId());
        return ResponseEntity.ok(chat);
    }

    @PostMapping("/direct/{targetUserId}")
    public ResponseEntity<ChatDTO> createDirectChat(
            @PathVariable Long targetUserId,
            @AuthenticationPrincipal UserPrincipal principal) {
        ChatDTO chat = chatService.createDirectChat(principal.getId(), targetUserId);
        return ResponseEntity.ok(chat);
    }

    @PostMapping(value = "/group", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ChatDTO> createGroupChat(
            @RequestParam("name") String name,
            @RequestParam(value = "icon", required = false) MultipartFile icon,
            @RequestParam("memberIds") List<Long> memberIds,
            @AuthenticationPrincipal UserPrincipal principal) {
        ChatDTO chat = chatService.createGroupChat(principal.getId(), name, icon, memberIds);
        return ResponseEntity.ok(chat);
    }

    @PostMapping("/{chatId}/members")
    public ResponseEntity<ChatDTO> addGroupMembers(
            @PathVariable Long chatId,
            @RequestParam("memberIds") List<Long> memberIds,
            @AuthenticationPrincipal UserPrincipal principal) {
        ChatDTO chat = chatService.addGroupMembers(chatId, principal.getId(), memberIds);
        return ResponseEntity.ok(chat);
    }

    @DeleteMapping("/{chatId}/members/{memberId}")
    public ResponseEntity<ChatDTO> removeGroupMember(
            @PathVariable Long chatId,
            @PathVariable Long memberId,
            @AuthenticationPrincipal UserPrincipal principal) {
        ChatDTO chat = chatService.removeGroupMember(chatId, principal.getId(), memberId);
        return ResponseEntity.ok(chat);
    }
}
