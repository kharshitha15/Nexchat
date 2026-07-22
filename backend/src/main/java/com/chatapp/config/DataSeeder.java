package com.chatapp.config;

import com.chatapp.entity.*;
import com.chatapp.repository.*;
import org.springframework.boot.CommandLineRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

import java.time.LocalDateTime;

@Component
public class DataSeeder implements CommandLineRunner {

    private final UserRepository userRepository;
    private final ChatRepository chatRepository;
    private final ChatMemberRepository chatMemberRepository;
    private final MessageRepository messageRepository;
    private final PasswordEncoder passwordEncoder;

    public DataSeeder(UserRepository userRepository,
                      ChatRepository chatRepository,
                      ChatMemberRepository chatMemberRepository,
                      MessageRepository messageRepository,
                      PasswordEncoder passwordEncoder) {
        this.userRepository = userRepository;
        this.chatRepository = chatRepository;
        this.chatMemberRepository = chatMemberRepository;
        this.messageRepository = messageRepository;
        this.passwordEncoder = passwordEncoder;
    }

    @Override
    @Transactional
    public void run(String... args) throws Exception {
        if (userRepository.findByUsername("alice").isPresent()) {
            return; // Already seeded
        }

        System.out.println("====== SEEDING REALISTIC DEMO DATA ======");

        // Create Users
        User alice = new User();
        alice.setUsername("alice");
        alice.setEmail("alice@example.com");
        alice.setPassword(passwordEncoder.encode("Password@123"));
        alice.setBio("Senior Software Engineer & Tech Lead");
        alice.setStatus(UserStatus.ONLINE);
        alice.setCreatedAt(LocalDateTime.now());
        alice.setUpdatedAt(LocalDateTime.now());
        alice = userRepository.save(alice);

        User bob = new User();
        bob.setUsername("bob");
        bob.setEmail("bob@example.com");
        bob.setPassword(passwordEncoder.encode("Password@123"));
        bob.setBio("UI/UX Designer | Making products beautiful");
        bob.setStatus(UserStatus.ONLINE);
        bob.setCreatedAt(LocalDateTime.now());
        bob.setUpdatedAt(LocalDateTime.now());
        bob = userRepository.save(bob);

        User admin = new User();
        admin.setUsername("admin");
        admin.setEmail("admin@example.com");
        admin.setPassword(passwordEncoder.encode("Admin@123"));
        admin.setBio("System Architect & Server Administrator");
        admin.setStatus(UserStatus.OFFLINE);
        admin.setLastSeen(LocalDateTime.now().minusHours(2));
        admin.setCreatedAt(LocalDateTime.now());
        admin.setUpdatedAt(LocalDateTime.now());
        admin = userRepository.save(admin);

        // Create a direct chat between Alice and Bob
        Chat directChat = new Chat();
        directChat.setGroup(false);
        directChat.setName("bob"); // Name field represents chat display name
        directChat.setCreatedAt(LocalDateTime.now());
        directChat = chatRepository.save(directChat);

        // Add Members to Direct Chat
        ChatMember memberAlice = new ChatMember(directChat, alice, ChatRole.MEMBER);
        memberAlice.setJoinedAt(LocalDateTime.now());
        chatMemberRepository.save(memberAlice);

        ChatMember memberBob = new ChatMember(directChat, bob, ChatRole.MEMBER);
        memberBob.setJoinedAt(LocalDateTime.now());
        chatMemberRepository.save(memberBob);

        // Create a Group Chat
        Chat groupChat = new Chat();
        groupChat.setGroup(true);
        groupChat.setName("Project Alpha Team");
        groupChat.setCreatedBy(admin);
        groupChat.setCreatedAt(LocalDateTime.now());
        groupChat = chatRepository.save(groupChat);

        // Add Members to Group Chat
        ChatMember gAdmin = new ChatMember(groupChat, admin, ChatRole.ADMIN);
        gAdmin.setJoinedAt(LocalDateTime.now());
        chatMemberRepository.save(gAdmin);

        ChatMember gAlice = new ChatMember(groupChat, alice, ChatRole.MEMBER);
        gAlice.setJoinedAt(LocalDateTime.now());
        chatMemberRepository.save(gAlice);

        ChatMember gBob = new ChatMember(groupChat, bob, ChatRole.MEMBER);
        gBob.setJoinedAt(LocalDateTime.now());
        chatMemberRepository.save(gBob);

        // Seed Sample Messages in Direct Chat
        Message m1 = new Message();
        m1.setChat(directChat);
        m1.setSender(alice);
        m1.setContent("Hey Bob, did you review the project proposal?");
        m1.setMessageType(MessageType.TEXT);
        m1.setTimestamp(LocalDateTime.now().minusMinutes(30));
        m1 = messageRepository.save(m1);

        Message m2 = new Message();
        m2.setChat(directChat);
        m2.setSender(bob);
        m2.setContent("Hey Alice! Yes, looks good. Let's send the PDF proposal here.");
        m2.setMessageType(MessageType.TEXT);
        m2.setTimestamp(LocalDateTime.now().minusMinutes(25));
        m2 = messageRepository.save(m2);

        // PDF file message
        Message m3 = new Message();
        m3.setChat(directChat);
        m3.setSender(bob);
        m3.setContent("Here is the updated proposal PDF file.");
        m3.setFileName("project_proposal_v2.pdf");
        m3.setFileUrl("/uploads/project_proposal_v2.pdf");
        m3.setMessageType(MessageType.PDF);
        m3.setTimestamp(LocalDateTime.now().minusMinutes(20));
        m3 = messageRepository.save(m3);

        // Image file message
        Message m4 = new Message();
        m4.setChat(directChat);
        m4.setSender(alice);
        m4.setContent("Great work on the color palette! Here is the mockup I checked.");
        m4.setFileName("palette_mockup.png");
        m4.setFileUrl("/uploads/palette_mockup.png");
        m4.setMessageType(MessageType.IMAGE);
        m4.setTimestamp(LocalDateTime.now().minusMinutes(15));
        m4 = messageRepository.save(m4);

        // Seed Sample Messages in Group Chat
        Message gm1 = new Message();
        gm1.setChat(groupChat);
        gm1.setSender(admin);
        gm1.setContent("Welcome everyone to the Project Alpha Team group chat!");
        gm1.setMessageType(MessageType.TEXT);
        gm1.setTimestamp(LocalDateTime.now().minusHours(1));
        gm1 = messageRepository.save(gm1);

        Message gm2 = new Message();
        gm2.setChat(groupChat);
        gm2.setSender(alice);
        gm2.setContent("Thanks admin, looking forward to starting development.");
        gm2.setMessageType(MessageType.TEXT);
        gm2.setTimestamp(LocalDateTime.now().minusMinutes(45));
        gm2 = messageRepository.save(gm2);

        System.out.println("====== DEMO DATA SEEDED SUCCESSFULLY ======");
    }
}
