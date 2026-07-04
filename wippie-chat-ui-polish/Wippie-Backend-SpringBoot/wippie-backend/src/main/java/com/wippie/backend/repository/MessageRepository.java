package com.wippie.backend.repository;

import com.wippie.backend.model.Message;
import org.springframework.data.jpa.repository.JpaRepository;

import java.util.List;

public interface MessageRepository extends JpaRepository<Message, Long> {

    List<Message> findBySender_IdAndReceiver_IdOrSender_IdAndReceiver_IdOrderBySentAtAsc(
            Long sender1,
            Long receiver1,
            Long sender2,
            Long receiver2
    );

    List<Message> findByChatIdOrderByTimestampAsc(String chatId);

    // Used by GET /api/chats — every message where the user is either the
    // sender or the receiver, in one indexed query instead of loading the
    // whole table with findAll() and filtering in Java.
    List<Message> findBySender_IdOrReceiver_IdOrderBySentAtAsc(Long senderId, Long receiverId);
}