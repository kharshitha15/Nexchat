package com.chatapp.service;

import com.chatapp.dto.ChatDTO;
import com.chatapp.dto.ChatMemberDTO;
import com.chatapp.dto.MessageDTO;
import com.chatapp.dto.UserDTO;
import com.chatapp.entity.*;
import com.chatapp.exception.BadRequestException;
import com.chatapp.exception.ResourceNotFoundException;
import com.chatapp.exception.UnauthorizedException;
import com.chatapp.repository.*;
import org.springframework.data.domain.PageRequest;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.util.ArrayList;
import java.util.List;
import java.util.Optional;
import java.util.stream.Collectors;

@Service
public class ChatService {

    private final ChatRepository chatRepository;
    private final ChatMemberRepository chatMemberRepository;
    private final UserRepository userRepository;
    private final MessageRepository messageRepository;
    private final MessageStatusRepository messageStatusRepository;
    private final FileStorageService fileStorageService;

    public ChatService(ChatRepository chatRepository, ChatMemberRepository chatMemberRepository,
                       UserRepository userRepository, MessageRepository messageRepository,
                       MessageStatusRepository messageStatusRepository, FileStorageService fileStorageService) {
        this.chatRepository = chatRepository;
        this.chatMemberRepository = chatMemberRepository;
        this.userRepository = userRepository;
        this.messageRepository = messageRepository;
        this.messageStatusRepository = messageStatusRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public Chat findById(Long id) {
        return chatRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Chat not found with id: " + id));
    }

    @Transactional(readOnly = true)
    public ChatDTO getChatById(Long chatId, Long userId) {
        Chat chat = findById(chatId);
        
        // Ensure user is a member of this chat
        if (!chatMemberRepository.existsByChatIdAndUserId(chatId, userId)) {
            throw new UnauthorizedException("You are not a participant in this conversation");
        }

        return convertToDTO(chat, userId);
    }

    @Transactional(readOnly = true)
    public List<ChatDTO> getUserChats(Long userId) {
        List<Chat> chats = chatRepository.findChatsByUserId(userId);
        return chats.stream()
                .map(chat -> convertToDTO(chat, userId))
                .collect(Collectors.toList());
    }

    @Transactional
    public ChatDTO createDirectChat(Long currentUserId, Long targetUserId) {
        if (currentUserId.equals(targetUserId)) {
            throw new BadRequestException("You cannot start a direct chat with yourself");
        }

        // Check if direct chat already exists
        Optional<Chat> existingChat = chatRepository.findDirectChatBetweenUsers(currentUserId, targetUserId);
        if (existingChat.isPresent()) {
            return convertToDTO(existingChat.get(), currentUserId);
        }

        User currentUser = userRepository.findById(currentUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Current user not found"));
        User targetUser = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Target user not found"));

        Chat chat = new Chat();
        chat.setGroup(false);
        Chat savedChat = chatRepository.save(chat);

        ChatMember member1 = new ChatMember(savedChat, currentUser, ChatRole.MEMBER);
        ChatMember member2 = new ChatMember(savedChat, targetUser, ChatRole.MEMBER);
        
        chatMemberRepository.save(member1);
        chatMemberRepository.save(member2);

        return convertToDTO(savedChat, currentUserId);
    }

    @Transactional
    public ChatDTO createGroupChat(Long creatorId, String name, MultipartFile icon, List<Long> memberIds) {
        if (name == null || name.trim().isEmpty()) {
            throw new BadRequestException("Group name cannot be empty");
        }

        User creator = userRepository.findById(creatorId)
                .orElseThrow(() -> new ResourceNotFoundException("Creator not found"));

        Chat chat = new Chat();
        chat.setGroup(true);
        chat.setName(name.trim());
        chat.setCreatedBy(creator);

        if (icon != null && !icon.isEmpty()) {
            String iconUrl = fileStorageService.storeFile(icon);
            chat.setGroupIcon(iconUrl);
        }

        Chat savedChat = chatRepository.save(chat);

        // Add creator as ADMIN
        ChatMember creatorMember = new ChatMember(savedChat, creator, ChatRole.ADMIN);
        chatMemberRepository.save(creatorMember);

        // Add other members
        for (Long memberId : memberIds) {
            if (!memberId.equals(creatorId)) {
                userRepository.findById(memberId).ifPresent(user -> {
                    ChatMember member = new ChatMember(savedChat, user, ChatRole.MEMBER);
                    chatMemberRepository.save(member);
                });
            }
        }

        return convertToDTO(savedChat, creatorId);
    }

    @Transactional
    public ChatDTO addGroupMembers(Long chatId, Long currentUserId, List<Long> newMemberIds) {
        Chat chat = findById(chatId);
        if (!chat.isGroup()) {
            throw new BadRequestException("Cannot add members to a 1-to-1 chat");
        }

        // Verify requestor is ADMIN in the group
        ChatMember requestor = chatMemberRepository.findByChatIdAndUserId(chatId, currentUserId)
                .orElseThrow(() -> new UnauthorizedException("You are not a participant in this group"));

        if (requestor.getRole() != ChatRole.ADMIN) {
            throw new UnauthorizedException("Only group admins can add new members");
        }

        for (Long memberId : newMemberIds) {
            if (!chatMemberRepository.existsByChatIdAndUserId(chatId, memberId)) {
                userRepository.findById(memberId).ifPresent(user -> {
                    ChatMember member = new ChatMember(chat, user, ChatRole.MEMBER);
                    chatMemberRepository.save(member);
                });
            }
        }

        return convertToDTO(chat, currentUserId);
    }

    @Transactional
    public ChatDTO removeGroupMember(Long chatId, Long currentUserId, Long memberIdToRemove) {
        Chat chat = findById(chatId);
        if (!chat.isGroup()) {
            throw new BadRequestException("Cannot remove members from a 1-to-1 chat");
        }

        // Verify requestor role
        ChatMember requestor = chatMemberRepository.findByChatIdAndUserId(chatId, currentUserId)
                .orElseThrow(() -> new UnauthorizedException("You are not a participant in this group"));

        // A user can remove themselves (leave group), but to remove others they must be an ADMIN
        if (!currentUserId.equals(memberIdToRemove) && requestor.getRole() != ChatRole.ADMIN) {
            throw new UnauthorizedException("Only group admins can remove members");
        }

        // Remove the member
        ChatMember memberToRemove = chatMemberRepository.findByChatIdAndUserId(chatId, memberIdToRemove)
                .orElseThrow(() -> new ResourceNotFoundException("Member to remove not found in this group"));

        chatMemberRepository.delete(memberToRemove);

        // If the group has no members left, we could optionally archive/delete it.
        // If the admin leaves and other members exist, assign new admin (simple logic: first member found)
        List<ChatMember> remainingMembers = chatMemberRepository.findByChatId(chatId);
        if (remainingMembers.isEmpty()) {
            chatRepository.delete(chat);
            return null;
        } else if (memberToRemove.getRole() == ChatRole.ADMIN && remainingMembers.stream().noneMatch(m -> m.getRole() == ChatRole.ADMIN)) {
            ChatMember nextAdmin = remainingMembers.get(0);
            nextAdmin.setRole(ChatRole.ADMIN);
            chatMemberRepository.save(nextAdmin);
        }

        return convertToDTO(chat, currentUserId);
    }

    private ChatDTO convertToDTO(Chat chat, Long currentUserId) {
        List<ChatMember> members = chatMemberRepository.findByChatId(chat.getId());
        List<ChatMemberDTO> memberDTOs = members.stream()
                .map(ChatMemberDTO::fromEntity)
                .collect(Collectors.toList());

        // Find latest message
        List<Message> latestMessages = messageRepository.findLatestMessageInChat(chat.getId(), PageRequest.of(0, 1));
        MessageDTO latestMessageDTO = latestMessages.isEmpty() ? null : MessageDTO.fromEntity(latestMessages.get(0));

        // Get unread count
        long unreadCount = messageStatusRepository.countUnreadMessages(chat.getId(), currentUserId);

        // Handle naming of direct chat: name should be the target user's username
        String name = chat.getName();
        String groupIcon = chat.getGroupIcon();
        if (!chat.isGroup()) {
            ChatMemberDTO otherMember = memberDTOs.stream()
                    .filter(m -> !m.user().id().equals(currentUserId))
                    .findFirst()
                    .orElse(null);
            if (otherMember != null) {
                name = otherMember.user().username();
                groupIcon = otherMember.user().profilePicture();
            }
        }

        return new ChatDTO(
                chat.getId(),
                name,
                chat.isGroup(),
                groupIcon,
                UserDTO.fromEntity(chat.getCreatedBy()),
                memberDTOs,
                latestMessageDTO,
                unreadCount
        );
    }
}
