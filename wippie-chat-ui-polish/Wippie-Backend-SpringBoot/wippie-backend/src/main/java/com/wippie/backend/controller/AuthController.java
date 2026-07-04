package com.wippie.backend.controller;

import com.wippie.backend.model.User;
import com.wippie.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.web.bind.annotation.*;

import java.time.Instant;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/auth")
public class AuthController {

    @Autowired
    private UserRepository userRepository;

    // BCryptPasswordEncoder only - not pulling in spring-boot-starter-security,
    // so no auto-configured login page/filter chain that would otherwise
    // start rejecting the existing open REST endpoints.
    private final BCryptPasswordEncoder passwordEncoder = new BCryptPasswordEncoder();

    // POST /api/auth/register
    // Frontend signup.html use pannum
    @PostMapping("/register")
    public ResponseEntity<?> register(@RequestBody Map<String, String> body) {
        String username = body.get("username");
        String emailRaw = body.get("email");
        String password = body.get("password");

        // Was missing entirely before: body.get("email").toLowerCase() would
        // NPE with an unhelpful 500 if the frontend ever sent a malformed
        // request instead of a clean 400.
        if (username == null || username.isBlank() || emailRaw == null || emailRaw.isBlank()
                || password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "username, email and password are required"));
        }

        String email = emailRaw.toLowerCase();

        if (userRepository.existsByEmail(email)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Email already registered"));
        }
        if (userRepository.existsByUsername(username)) {
            return ResponseEntity.badRequest().body(Map.of("error", "Username already taken"));
        }

        User user = User.builder()
                .username(username)
                .email(email)
                // Was stored in plain text before - now hashed with BCrypt so
                // the raw password never touches the database.
                .password(passwordEncoder.encode(password))
                .joinDate(Instant.now().toString())
                .profileComplete(false)
                .build();

        User saved = userRepository.save(user);
        return ResponseEntity.ok(Map.of("success", true, "userId", saved.getId()));
    }

    // POST /api/auth/login
    // Frontend login.html use pannum
    @PostMapping("/login")
    public ResponseEntity<?> login(@RequestBody Map<String, String> body) {
        String emailRaw = body.get("email");
        String password = body.get("password");

        if (emailRaw == null || emailRaw.isBlank() || password == null || password.isBlank()) {
            return ResponseEntity.badRequest().body(Map.of("error", "email and password are required"));
        }

        String email = emailRaw.toLowerCase();

        Optional<User> userOpt = userRepository.findByEmail(email);
        // Was: userOpt.get().getPassword().equals(password) - plain text
        // comparison. Now verifies against the BCrypt hash.
        if (userOpt.isEmpty() || !passwordEncoder.matches(password, userOpt.get().getPassword())) {
            return ResponseEntity.badRequest().body(Map.of("error", "Invalid email or password"));
        }

        User user = userOpt.get();
        return ResponseEntity.ok(Map.of(
                "success", true,
                "user", Map.of(
                        "id", user.getId(),
                        "username", user.getUsername(),
                        "email", user.getEmail(),
                        "profileComplete", user.isProfileComplete(),
                        "avatar", user.getAvatar() != null ? user.getAvatar() : "",
                        "bio", user.getBio() != null ? user.getBio() : "",
                        "phone", user.getPhone() != null ? user.getPhone() : ""
                )
        ));
    }
}
