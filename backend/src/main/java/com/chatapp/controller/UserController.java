package com.chatapp.controller;

import com.chatapp.config.UserPrincipal;
import com.chatapp.dto.UserDTO;
import com.chatapp.service.UserService;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.util.List;

@RestController
@RequestMapping("/api/users")
public class UserController {

    private final UserService userService;

    public UserController(UserService userService) {
        this.userService = userService;
    }

    @GetMapping("/search")
    public ResponseEntity<List<UserDTO>> searchUsers(
            @RequestParam("q") String query,
            @AuthenticationPrincipal UserPrincipal principal) {
        List<UserDTO> users = userService.searchUsers(query, principal.getId());
        return ResponseEntity.ok(users);
    }

    @PutMapping(value = "/profile", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<UserDTO> updateProfile(
            @RequestParam(value = "bio", required = false) String bio,
            @RequestParam(value = "file", required = false) MultipartFile file,
            @AuthenticationPrincipal UserPrincipal principal) {
        UserDTO updatedUser = userService.updateProfile(principal.getId(), bio, file);
        return ResponseEntity.ok(updatedUser);
    }
}
