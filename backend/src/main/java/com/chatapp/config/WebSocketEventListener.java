package com.chatapp.config;

import com.chatapp.entity.UserStatus;
import com.chatapp.service.UserService;
import org.slf4j.Logger;
import org.slf4j.LoggerFactory;
import org.springframework.context.event.EventListener;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.messaging.simp.stomp.StompHeaderAccessor;
import org.springframework.stereotype.Component;
import org.springframework.web.socket.messaging.SessionConnectEvent;
import org.springframework.web.socket.messaging.SessionDisconnectEvent;

import java.security.Principal;
import java.time.LocalDateTime;
import java.util.HashMap;
import java.util.Map;

@Component
public class WebSocketEventListener {

    private static final Logger logger = LoggerFactory.getLogger(WebSocketEventListener.class);

    private final UserService userService;
    private final SimpMessagingTemplate messagingTemplate;

    public WebSocketEventListener(UserService userService, SimpMessagingTemplate messagingTemplate) {
        this.userService = userService;
        this.messagingTemplate = messagingTemplate;
    }

    @EventListener
    public void handleWebSocketConnectListener(SessionConnectEvent event) {
        StompHeaderAccessor sha = StompHeaderAccessor.wrap(event.getMessage());
        Principal principal = sha.getUser();
        if (principal != null) {
            String username = principal.getName();
            logger.info("User connected via WebSocket: {}", username);
            
            userService.updateUserPresenceByUsername(username, UserStatus.ONLINE);

            // Broadcast ONLINE status change globally
            Map<String, Object> presenceEvent = new HashMap<>();
            presenceEvent.put("username", username);
            presenceEvent.put("status", "ONLINE");
            messagingTemplate.convertAndSend("/topic/presence", presenceEvent);
        }
    }

    @EventListener
    public void handleWebSocketDisconnectListener(SessionDisconnectEvent event) {
        StompHeaderAccessor sha = StompHeaderAccessor.wrap(event.getMessage());
        Principal principal = sha.getUser();
        if (principal != null) {
            String username = principal.getName();
            logger.info("User disconnected via WebSocket: {}", username);
            
            userService.updateUserPresenceByUsername(username, UserStatus.OFFLINE);

            // Broadcast OFFLINE status change globally
            Map<String, Object> presenceEvent = new HashMap<>();
            presenceEvent.put("username", username);
            presenceEvent.put("status", "OFFLINE");
            presenceEvent.put("lastSeen", LocalDateTime.now());
            messagingTemplate.convertAndSend("/topic/presence", presenceEvent);
        }
    }
}
