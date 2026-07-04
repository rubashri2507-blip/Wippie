package com.wippie.backend.model;

import jakarta.persistence.*;
import lombok.*;
import java.time.LocalDateTime;
@Entity
@Table(name = "messages")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Message {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // chatId = senderId + "_" + receiverId (sorted for consistency)
    @Column(name = "chat_id", nullable = false)
    private String chatId;


    @ManyToOne
    @JoinColumn(name="sender_id")
    private User sender;

    @ManyToOne
    @JoinColumn(name="receiver_id")
    private User receiver;

    @Column(columnDefinition = "TEXT")
    private String message;

    private LocalDateTime sentAt;

    private boolean seen;

    @Column(nullable = false, length = 5000)
    private String content;

    private String timestamp;

    private String type; // "text", "image"
}
