package com.orcatech.platform.repository;

import com.orcatech.platform.entity.AiResource;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface AiResourceRepository extends JpaRepository<AiResource, UUID> {
    Optional<AiResource> findBySlug(String slug);
    List<AiResource> findAllByModerationStatusOrderByCreatedAtDesc(String moderationStatus);

    @Query(value = """
        SELECT * FROM ai_resources r
        WHERE r.moderation_status = 'APPROVED'
          AND (CAST(:platform AS text) IS NULL OR CAST(:platform AS text) = '' OR CAST(:platform AS text) = ANY(r.supported_platforms))
          AND (CAST(:q AS text) IS NULL OR CAST(:q AS text) = '' OR r.search_vector @@ plainto_tsquery('simple', CAST(:q AS text)))
        ORDER BY r.created_at DESC
        """, nativeQuery = true)
    List<AiResource> filterApprovedResources(@Param("platform") String platform, @Param("q") String q);
}
