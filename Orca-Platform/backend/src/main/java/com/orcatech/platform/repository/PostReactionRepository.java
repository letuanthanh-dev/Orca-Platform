package com.orcatech.platform.repository;

import com.orcatech.platform.entity.PostReaction;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface PostReactionRepository extends JpaRepository<PostReaction, PostReaction.PostReactionId> {
    long countByPostId(UUID postId);
}
