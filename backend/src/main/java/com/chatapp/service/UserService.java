package com.chatapp.service;

import com.chatapp.dto.UserDTO;
import com.chatapp.entity.User;
import com.chatapp.entity.UserStatus;
import com.chatapp.exception.ResourceNotFoundException;
import com.chatapp.repository.UserRepository;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;
import org.springframework.web.multipart.MultipartFile;

import java.time.LocalDateTime;
import java.util.List;
import java.util.stream.Collectors;

@Service
public class UserService {

    private final UserRepository userRepository;
    private final FileStorageService fileStorageService;

    public UserService(UserRepository userRepository, FileStorageService fileStorageService) {
        this.userRepository = userRepository;
        this.fileStorageService = fileStorageService;
    }

    @Transactional(readOnly = true)
    public User findById(Long id) {
        return userRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with id: " + id));
    }

    @Transactional(readOnly = true)
    public User findByUsername(String username) {
        return userRepository.findByUsername(username)
                .orElseThrow(() -> new ResourceNotFoundException("User not found with username: " + username));
    }

    @Transactional(readOnly = true)
    public List<UserDTO> searchUsers(String query, Long currentUserId) {
        return userRepository.searchUsers(query).stream()
                .filter(user -> !user.getId().equals(currentUserId)) // Exclude self from search
                .map(UserDTO::fromEntity)
                .collect(Collectors.toList());
    }

    @Transactional
    public UserDTO updateProfile(Long userId, String bio, MultipartFile file) {
        User user = findById(userId);

        if (bio != null) {
            user.setBio(bio);
        }

        if (file != null && !file.isEmpty()) {
            String profilePictureUrl = fileStorageService.storeFile(file);
            user.setProfilePicture(profilePictureUrl);
        }

        User updatedUser = userRepository.save(user);
        return UserDTO.fromEntity(updatedUser);
    }

    @Transactional
    public void updateUserPresence(Long userId, UserStatus status) {
        userRepository.findById(userId).ifPresent(user -> {
            user.setStatus(status);
            if (status == UserStatus.OFFLINE) {
                user.setLastSeen(LocalDateTime.now());
            }
            userRepository.save(user);
        });
    }

    @Transactional
    public void updateUserPresenceByUsername(String username, UserStatus status) {
        userRepository.findByUsername(username).ifPresent(user -> {
            user.setStatus(status);
            if (status == UserStatus.OFFLINE) {
                user.setLastSeen(LocalDateTime.now());
            }
            userRepository.save(user);
        });
    }
}
