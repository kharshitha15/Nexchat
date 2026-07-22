package com.chatapp.service;

import com.chatapp.entity.*;
import com.chatapp.exception.BadRequestException;
import com.chatapp.exception.UnauthorizedException;
import com.chatapp.repository.*;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.InjectMocks;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
public class ChatServiceTest {

    @Mock
    private ChatRepository chatRepository;

    @Mock
    private ChatMemberRepository chatMemberRepository;

    @Mock
    private UserRepository userRepository;

    @Mock
    private MessageRepository messageRepository;

    @Mock
    private MessageStatusRepository messageStatusRepository;

    @Mock
    private FileStorageService fileStorageService;

    @InjectMocks
    private ChatService chatService;

    private User currentUser;
    private User targetUser;
    private Chat directChat;
    private Chat groupChat;

    @BeforeEach
    void setUp() {
        currentUser = new User();
        currentUser.setId(1L);
        currentUser.setUsername("current_user");

        targetUser = new User();
        targetUser.setId(2L);
        targetUser.setUsername("target_user");

        directChat = new Chat();
        directChat.setId(10L);
        directChat.setGroup(false);

        groupChat = new Chat();
        groupChat.setId(20L);
        groupChat.setGroup(true);
    }

    @Test
    void getChatById_WhenUserIsNotMember_ShouldThrowUnauthorizedException() {
        // Arrange
        when(chatRepository.findById(10L)).thenReturn(Optional.of(directChat));
        when(chatMemberRepository.existsByChatIdAndUserId(10L, 1L)).thenReturn(false);

        // Act & Assert
        assertThrows(UnauthorizedException.class, () -> {
            chatService.getChatById(10L, 1L);
        });

        verify(chatRepository).findById(10L);
        verify(chatMemberRepository).existsByChatIdAndUserId(10L, 1L);
    }

    @Test
    void addGroupMembers_WhenRequestorIsNotAdmin_ShouldThrowUnauthorizedException() {
        // Arrange
        when(chatRepository.findById(20L)).thenReturn(Optional.of(groupChat));

        ChatMember nonAdminMember = new ChatMember(groupChat, currentUser, ChatRole.MEMBER);
        when(chatMemberRepository.findByChatIdAndUserId(20L, 1L)).thenReturn(Optional.of(nonAdminMember));

        List<Long> newMembers = List.of(3L);

        // Act & Assert
        assertThrows(UnauthorizedException.class, () -> {
            chatService.addGroupMembers(20L, 1L, newMembers);
        });

        verify(chatRepository).findById(20L);
        verify(chatMemberRepository).findByChatIdAndUserId(20L, 1L);
        verifyNoMoreInteractions(chatMemberRepository);
    }

    @Test
    void removeGroupMember_WhenUserRemovesThemselves_ShouldSucceed() {
        // Arrange
        when(chatRepository.findById(20L)).thenReturn(Optional.of(groupChat));

        ChatMember memberToRemove = new ChatMember(groupChat, currentUser, ChatRole.MEMBER);
        when(chatMemberRepository.findByChatIdAndUserId(20L, 1L)).thenReturn(Optional.of(memberToRemove));
        
        List<ChatMember> remainingMembers = new ArrayList<>();
        remainingMembers.add(new ChatMember(groupChat, targetUser, ChatRole.ADMIN));
        when(chatMemberRepository.findByChatId(20L)).thenReturn(remainingMembers);

        // Act
        chatService.removeGroupMember(20L, 1L, 1L);

        // Assert
        verify(chatMemberRepository).delete(memberToRemove);
    }

    @Test
    void removeGroupMember_WhenNonAdminRemovesOthers_ShouldThrowUnauthorizedException() {
        // Arrange
        when(chatRepository.findById(20L)).thenReturn(Optional.of(groupChat));

        ChatMember nonAdminRequestor = new ChatMember(groupChat, currentUser, ChatRole.MEMBER);
        when(chatMemberRepository.findByChatIdAndUserId(20L, 1L)).thenReturn(Optional.of(nonAdminRequestor));

        // Act & Assert
        assertThrows(UnauthorizedException.class, () -> {
            chatService.removeGroupMember(20L, 1L, 2L); // User 1 trying to remove User 2
        });

        verify(chatRepository).findById(20L);
        verify(chatMemberRepository).findByChatIdAndUserId(20L, 1L);
        verify(chatMemberRepository, never()).delete(any());
    }
}
