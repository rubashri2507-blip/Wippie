package com.wippie.backend.controller;

import com.wippie.backend.model.Message;
import com.wippie.backend.model.User;
import com.wippie.backend.repository.MessageRepository;
import com.wippie.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.time.LocalDateTime;
import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api")
public class ChatController {

    @Autowired
    private MessageRepository messageRepository;

    @Autowired
    private UserRepository userRepository;

    // chatId = smallerId_biggerId
    private String buildChatId(Long a, Long b) {
        return (a < b) ? a + "_" + b : b + "_" + a;
    }

    /**
     * Converts a Message entity into a flat, safe response map.
     *
     * WHY THIS EXISTS:
     * Message.sender and Message.receiver are full User entities. Returning
     * the entity directly (as the old code did) serializes nested
     * "sender": { ...password... } / "receiver": { ...password... } objects,
     * which (1) leaks every user's password hash over the API, and (2) does
     * not match what js/storage.js and js/chat-room.js expect. Both of those
     * files read msg.senderId / msg.receiverId as flat primitives, not
     * msg.sender.id. So without this flattening, every chat/message screen
     * silently breaks (undefined senderId) in addition to the security leak.
     */
    private Map<String, Object> toMessageResponse(Message m) {
        Map<String, Object> map = new LinkedHashMap<>();
        map.put("id", m.getId());
        map.put("chatId", m.getChatId());
        map.put("senderId", m.getSender() != null ? m.getSender().getId() : null);
        map.put("receiverId", m.getReceiver() != null ? m.getReceiver().getId() : null);
        map.put("content", m.getContent());
        map.put("timestamp", m.getTimestamp());
        map.put("type", m.getType() != null ? m.getType() : "text");
        map.put("seen", m.isSeen());
        return map;
    }

    // ====================================
    // GET CHAT MESSAGES (one conversation)
    // ====================================
    @GetMapping("/messages")
    public ResponseEntity<?> getMessages(
            @RequestParam Long senderId,
            @RequestParam Long receiverId) {

        String chatId = buildChatId(senderId, receiverId);

        List<Message> messages =
                messageRepository.findByChatIdOrderByTimestampAsc(chatId);

        return ResponseEntity.ok(messages.stream().map(this::toMessageResponse).toList());
    }

    // ====================================
    // SEND MESSAGE
    // ====================================
    @PostMapping("/messages")
    public ResponseEntity<?> sendMessage(
            @RequestBody Map<String, Object> body) {

        if (body.get("senderId") == null || body.get("receiverId") == null
                || body.get("content") == null || body.get("content").toString().isBlank()) {
            return ResponseEntity.badRequest().body(
                    Map.of("success", false, "message", "senderId, receiverId and content are required"));
        }

        Long senderId = Long.valueOf(body.get("senderId").toString());
        Long receiverId = Long.valueOf(body.get("receiverId").toString());
        String content = body.get("content").toString();
        String type = body.getOrDefault("type", "text").toString();

        Optional<User> sender = userRepository.findById(senderId);
        Optional<User> receiver = userRepository.findById(receiverId);

        if (sender.isEmpty() || receiver.isEmpty()) {
            return ResponseEntity.badRequest().body(
                    Map.of("success", false, "message", "User not found"));
        }

        LocalDateTime now = LocalDateTime.now();

        Message message = Message.builder()
                .chatId(buildChatId(senderId, receiverId))
                .sender(sender.get())
                .receiver(receiver.get())
                .message(content)
                .content(content)
                .type(type)
                .timestamp(now.toString())
                .sentAt(now)
                .seen(false)
                .build();

        Message saved = messageRepository.save(message);

        return ResponseEntity.status(HttpStatus.CREATED).body(toMessageResponse(saved));
    }

    // ====================================
    // GET ALL CHATS OF USER (all messages the user is part of)
    // ====================================
    @GetMapping("/chats")
    public ResponseEntity<?> getChats(
            @RequestParam Long userId) {

        // Was: messageRepository.findAll() + filter in Java, i.e. loading the
        // ENTIRE messages table on every call regardless of user. Replaced
        // with a proper WHERE-clause query scoped to this user.
        List<Message> mine =
                messageRepository.findBySender_IdOrReceiver_IdOrderBySentAtAsc(userId, userId);

        return ResponseEntity.ok(mine.stream().map(this::toMessageResponse).toList());
    }
}
