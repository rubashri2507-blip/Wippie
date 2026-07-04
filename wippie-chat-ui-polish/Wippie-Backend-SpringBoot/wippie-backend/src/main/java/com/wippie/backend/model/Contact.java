package com.wippie.backend.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "contacts")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class Contact {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    // Contact owner (which user's contact list)
    @ManyToOne
    @JoinColumn(name = "owner_id")
    private User owner;

    // The contact's info (manually added by user, like WhatsApp contacts)

    @ManyToOne
    @JoinColumn(name = "contact_user_id")
    private User contactUser;

   

    @Column(length = 2000)
    private String avatar;

    private String nickname;

    private boolean blocked = false;
}
