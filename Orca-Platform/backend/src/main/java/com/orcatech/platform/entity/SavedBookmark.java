package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "saved_bookmarks")
public class SavedBookmark {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "user_id", nullable = false)
    private UUID userId;

    @Column(name = "post_id")
    private UUID postId;

    @Column(name = "resource_id")
    private UUID resourceId;

    @Column(name = "is_bookmarked", nullable = false)
    private boolean bookmarked = true;

    @Column(name = "reading_progress_pct", nullable = false)
    private short readingProgressPct = 0;

    @Column(name = "personal_note", nullable = false, columnDefinition = "TEXT")
    private String personalNote = "";

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public UUID getPostId() { return postId; }
    public void setPostId(UUID postId) { this.postId = postId; }
    public UUID getResourceId() { return resourceId; }
    public void setResourceId(UUID resourceId) { this.resourceId = resourceId; }
    public boolean isBookmarked() { return bookmarked; }
    public void setBookmarked(boolean bookmarked) { this.bookmarked = bookmarked; }
    public short getReadingProgressPct() { return readingProgressPct; }
    public void setReadingProgressPct(short pct) { this.readingProgressPct = pct; }
    public String getPersonalNote() { return personalNote; }
    public void setPersonalNote(String note) { this.personalNote = note; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}
