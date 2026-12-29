package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.io.Serializable;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "post_reactions")
@IdClass(PostReaction.PostReactionId.class)
public class PostReaction {
    @Id
    @Column(name = "post_id")
    private UUID postId;

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "reaction_type", nullable = false, length = 16)
    private String reactionType = "UPVOTE";

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public PostReaction() {}
    public PostReaction(UUID postId, UUID userId, String reactionType) {
        this.postId = postId;
        this.userId = userId;
        this.reactionType = reactionType;
    }

    public UUID getPostId() { return postId; }
    public UUID getUserId() { return userId; }
    public String getReactionType() { return reactionType; }
    public void setReactionType(String reactionType) { this.reactionType = reactionType; }

    public static class PostReactionId implements Serializable {
        private UUID postId;
        private UUID userId;
        public PostReactionId() {}
        public PostReactionId(UUID postId, UUID userId) { this.postId = postId; this.userId = userId; }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof PostReactionId that)) return false;
            return Objects.equals(postId, that.postId) && Objects.equals(userId, that.userId);
        }
        @Override public int hashCode() { return Objects.hash(postId, userId); }
    }
}
