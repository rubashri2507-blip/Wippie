package com.wippie.backend.controller;

import com.wippie.backend.model.User;
import com.wippie.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/users")
public class UserController {

    @Autowired
    private UserRepository userRepository;

    // GET /api/users/{id}
    // Profile page use pannum
    @GetMapping("/{id}")
    public ResponseEntity<?> getUser(@PathVariable Long id) {
        Optional<User> userOpt = userRepository.findById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        User user = userOpt.get();
        return ResponseEntity.ok(Map.of(
                "id", user.getId(),
                "username", user.getUsername(),
                "email", user.getEmail(),
                "phone", user.getPhone() != null ? user.getPhone() : "",
                "bio", user.getBio() != null ? user.getBio() : "",
                "avatar", user.getAvatar() != null ? user.getAvatar() : "",
                "profileComplete", user.isProfileComplete(),
                "joinDate", user.getJoinDate() != null ? user.getJoinDate() : ""
        ));
    }

    // PUT /api/users/{id}
    // create-profile.html & edit-profile.html use pannum
    @PutMapping("/{id}")
    public ResponseEntity<?> updateUser(@PathVariable Long id, @RequestBody Map<String, Object> body) {
        Optional<User> userOpt = userRepository.findById(id);
        if (userOpt.isEmpty()) {
            return ResponseEntity.notFound().build();
        }

        User user = userOpt.get();

        if (body.containsKey("username")) user.setUsername((String) body.get("username"));
        if (body.containsKey("phone"))    user.setPhone((String) body.get("phone"));
        if (body.containsKey("bio"))      user.setBio((String) body.get("bio"));
        if (body.containsKey("avatar"))   user.setAvatar((String) body.get("avatar"));
        if (body.containsKey("profileComplete")) {
            user.setProfileComplete((Boolean) body.get("profileComplete"));
        }

        userRepository.save(user);
        return ResponseEntity.ok(Map.of("success", true));
    }
}
