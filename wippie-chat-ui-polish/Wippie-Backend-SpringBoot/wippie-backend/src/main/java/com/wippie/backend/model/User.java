package com.wippie.backend.model;

import jakarta.persistence.*;
import lombok.*;

@Entity
@Table(name = "users")
@Data
@NoArgsConstructor
@AllArgsConstructor
@Builder
public class User {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(unique = true, nullable = false)
    private String username;

    @Column(unique = true, nullable = false)
    private String email;

    @Column(nullable = false)
    private String password;

    private String phone;

    @Column(length = 500)
    private String bio;

    @Lob
    @Column(columnDefinition = "LONGTEXT")
    private String avatar;

    @Column(name = "profile_complete")
    private boolean profileComplete = false;

    @Column(name = "join_date")
    private String joinDate;
}
