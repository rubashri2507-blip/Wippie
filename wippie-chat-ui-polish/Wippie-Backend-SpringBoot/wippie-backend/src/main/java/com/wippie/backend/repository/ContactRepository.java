package com.wippie.backend.repository;

import com.wippie.backend.model.Contact;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;

public interface ContactRepository extends JpaRepository<Contact, Long> {
    // Note: this was previously declared twice under two different method
    // names (findByOwner_IdAndBlocked / findByOwnerIdAndBlocked). Spring Data
    // parses both to the exact same query (Owner.id = ? AND blocked = ?), so
    // it was redundant, not broken - removed the duplicate.
    List<Contact> findByOwner_IdAndBlocked(Long ownerId, boolean blocked);
}
