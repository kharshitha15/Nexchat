package com.chatapp.controller;

import com.chatapp.dto.TypingDTO;
import org.springframework.messaging.handler.annotation.DestinationVariable;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.SendTo;
import org.springframework.stereotype.Controller;

import java.security.Principal;

@Controller
public class WSMessageController {

    @MessageMapping("/chat/{chatId}/typing")
    @SendTo("/topic/chat/{chatId}/typing")
    public TypingDTO broadcastTyping(
            @DestinationVariable Long chatId,
            TypingDTO typingDTO,
            Principal principal) {
        // Enforce the sender username based on the authenticated WebSocket session principal
        String username = principal != null ? principal.getName() : typingDTO.username();
        return new TypingDTO(chatId, username, typingDTO.isTyping());
    }
}
