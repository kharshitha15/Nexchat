package com.chatapp.repository;

import com.chatapp.entity.Chat;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface ChatRepository extends JpaRepository<Chat, Long> {

    @Query("SELECT cm.chat FROM ChatMember cm WHERE cm.user.id = :userId ORDER BY cm.chat.createdAt DESC")
    List<Chat> findChatsByUserId(@Param("userId") Long userId);

    @Query("SELECT cm1.chat FROM ChatMember cm1 " +
           "JOIN ChatMember cm2 ON cm1.chat.id = cm2.chat.id " +
           "WHERE cm1.chat.isGroup = false " +
           "AND cm1.user.id = :userId1 " +
           "AND cm2.user.id = :userId2")
    Optional<Chat> findDirectChatBetweenUsers(@Param("userId1") Long userId1, @Param("userId2") Long userId2);
}
