package com.orcatech.platform.repository;

import com.orcatech.platform.entity.ModerationReview;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ModerationReviewRepository extends JpaRepository<ModerationReview, UUID> {
    List<ModerationReview> findAllByResourceIdOrderByReviewedAtDesc(UUID resourceId);
}
