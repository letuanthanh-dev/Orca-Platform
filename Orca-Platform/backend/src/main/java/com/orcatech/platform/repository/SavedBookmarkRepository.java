package com.orcatech.platform.repository;

import com.orcatech.platform.entity.SavedBookmark;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SavedBookmarkRepository extends JpaRepository<SavedBookmark, UUID> {
    List<SavedBookmark> findAllByUserId(UUID userId);
    Optional<SavedBookmark> findByUserIdAndPostId(UUID userId, UUID postId);
}
