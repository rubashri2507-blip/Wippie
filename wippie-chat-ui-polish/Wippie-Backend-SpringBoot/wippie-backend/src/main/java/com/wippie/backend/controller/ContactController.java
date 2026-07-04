package com.wippie.backend.controller;

import com.wippie.backend.model.Contact;
import com.wippie.backend.model.User;
import com.wippie.backend.repository.ContactRepository;
import com.wippie.backend.repository.UserRepository;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.LinkedHashMap;
import java.util.List;
import java.util.Map;
import java.util.Optional;

@RestController
@RequestMapping("/api/contacts")
public class ContactController {

    @Autowired
    private ContactRepository contactRepository;

    @Autowired
    private UserRepository userRepository;

    /**
     * Builds the contact response map safely.
     *
     * WHY THIS EXISTS:
     * The old code used Map.of(...), which throws a NullPointerException the
     * instant ANY value passed to it is null. contactUserId/phone/avatar are
     * null on purpose for manually-added contacts that haven't matched a real
     * Wippie user yet (normal, expected case - like adding a phone-book
     * contact on WhatsApp who hasn't installed the app). That meant
     * GET /api/contacts and /api/contacts/blocked crashed with a 500 as soon
     * as a single contact like that existed. LinkedHashMap allows null values.
     */
    private Map<String, Object> toContactResponse(Contact c) {
        Map<String, Object> map = new LinkedHashMap<>();
        User cu = c.getContactUser();
        map.put("id", c.getId());
        map.put("contactUserId", cu != null ? cu.getId() : null);
        map.put("name", cu != null ? cu.getUsername() : c.getNickname());
        map.put("nickname", c.getNickname());
        map.put("phone", cu != null ? cu.getPhone() : "");
        map.put("avatar", cu != null && cu.getAvatar() != null ? cu.getAvatar() : (c.getAvatar() != null ? c.getAvatar() : ""));
        map.put("blocked", c.isBlocked());
        return map;
    }

    // ==========================
    // GET CONTACTS
    // ==========================
    @GetMapping
    public ResponseEntity<?> getContacts(@RequestParam Long userId) {
        List<Contact> contacts = contactRepository.findByOwner_IdAndBlocked(userId, false);
        return ResponseEntity.ok(contacts.stream().map(this::toContactResponse).toList());
    }

    // ==========================
    // GET BLOCKED CONTACTS
    // ==========================
    @GetMapping("/blocked")
    public ResponseEntity<?> getBlocked(@RequestParam Long userId) {
        List<Contact> blocked = contactRepository.findByOwner_IdAndBlocked(userId, true);
        return ResponseEntity.ok(blocked.stream().map(this::toContactResponse).toList());
    }

    // ==========================
    // ADD CONTACT
    // ==========================
    @PostMapping
    public ResponseEntity<?> addContact(@RequestBody Map<String, Object> body) {

        if (body.get("ownerId") == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "ownerId is required"));
        }

        Long ownerId = Long.valueOf(body.get("ownerId").toString());
        Optional<User> owner = userRepository.findById(ownerId);

        if (owner.isEmpty()) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "Owner not found"));
        }

        String phone = body.getOrDefault("phone", "").toString();

        Object nicknameRaw = body.containsKey("nickname") ? body.get("nickname") : body.get("name");
        if (nicknameRaw == null) {
            return ResponseEntity.badRequest().body(Map.of("success", false, "message", "name or nickname is required"));
        }
        String nickname = nicknameRaw.toString();

        User contactUser = null;
        if (!phone.isBlank()) {
            contactUser = userRepository.findByPhone(phone).orElse(null);
        }

        Contact contact = Contact.builder()
                .owner(owner.get())
                .contactUser(contactUser)
                .nickname(nickname)
                .avatar(contactUser != null ? contactUser.getAvatar() : "")
                .blocked(false)
                .build();

        Contact saved = contactRepository.save(contact);

        return ResponseEntity.ok(toContactResponse(saved));
    }

    // ==========================
    // BLOCK CONTACT
    // ==========================
    @PutMapping("/{id}/block")
    public ResponseEntity<?> blockContact(@PathVariable Long id) {
        Optional<Contact> contact = contactRepository.findById(id);
        if (contact.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        contact.get().setBlocked(true);
        contactRepository.save(contact.get());
        return ResponseEntity.ok(Map.of("success", true));
    }

    // ==========================
    // UNBLOCK CONTACT
    // ==========================
    @PutMapping("/{id}/unblock")
    public ResponseEntity<?> unblockContact(@PathVariable Long id) {
        Optional<Contact> contact = contactRepository.findById(id);
        if (contact.isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        contact.get().setBlocked(false);
        contactRepository.save(contact.get());
        return ResponseEntity.ok(Map.of("success", true));
    }

    // ==========================
    // DELETE CONTACT
    // ==========================
    @DeleteMapping("/{id}")
    public ResponseEntity<?> deleteContact(@PathVariable Long id) {
        if (contactRepository.findById(id).isEmpty()) {
            return ResponseEntity.notFound().build();
        }
        contactRepository.deleteById(id);
        return ResponseEntity.ok(Map.of("success", true));
    }
}
