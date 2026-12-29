package com.orcatech.platform.repository;

import com.orcatech.platform.entity.PostComment;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface PostCommentRepository extends JpaRepository<PostComment, UUID> {
    List<PostComment> findAllByPostIdOrderByCreatedAtAsc(UUID postId);
}
