package com.chatapp.repository;

import com.chatapp.entity.MessageStatus;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import org.springframework.stereotype.Repository;

import java.util.List;
import java.util.Optional;

@Repository
public interface MessageStatusRepository extends JpaRepository<MessageStatus, Long> {

    Optional<MessageStatus> findByMessageIdAndUserId(Long messageId, Long userId);

    List<MessageStatus> findByMessageId(Long messageId);

    @Query("SELECT COUNT(m) FROM Message m " +
           "WHERE m.chat.id = :chatId " +
           "AND m.sender.id != :userId " +
           "AND m.id NOT IN (" +
           "  SELECT ms.message.id FROM MessageStatus ms " +
           "  WHERE ms.user.id = :userId AND ms.status = 'READ'" +
           ")")
    long countUnreadMessages(@Param("chatId") Long chatId, @Param("userId") Long userId);
    
    @Query("SELECT ms FROM MessageStatus ms WHERE ms.message.chat.id = :chatId AND ms.user.id = :userId AND ms.status != 'READ'")
    List<MessageStatus> findUnreadStatusesForUserInChat(@Param("chatId") Long chatId, @Param("userId") Long userId);
}
