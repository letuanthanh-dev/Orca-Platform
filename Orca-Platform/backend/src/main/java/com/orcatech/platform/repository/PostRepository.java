package com.orcatech.platform.repository;

import com.orcatech.platform.entity.Post;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface PostRepository extends JpaRepository<Post, UUID> {
    Optional<Post> findBySlug(String slug);

    List<Post> findAllByStatusOrderByAdminFoundationDescCreatedAtAsc(String status);

    default List<Post> findAllPublishedOrdered() {
        return findAllByStatusOrderByAdminFoundationDescCreatedAtAsc("PUBLISHED");
    }

    @Query(value = """
        SELECT * FROM posts p
        WHERE p.status = 'PUBLISHED'
          AND p.search_vector @@ plainto_tsquery('simple', :query)
        ORDER BY p.is_admin_foundation DESC, ts_rank(p.search_vector, plainto_tsquery('simple', :query)) DESC
        """, nativeQuery = true)
    List<Post> searchPublishedFullText(@Param("query") String query);

    default List<Post> searchFullText(String query) {
        return searchPublishedFullText(query);
    }
}
