package com.orcatech.platform.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "ai_resources")
public class AiResource {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "owner_id", nullable = false)
    private User owner;

    @Column(name = "linked_post_id")
    private UUID linkedPostId;

    @Column(nullable = false, unique = true, length = 220)
    private String slug;

    @Column(name = "resource_type", nullable = false, length = 24)
    private String resourceType;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "supported_platforms", columnDefinition = "text[]", nullable = false)
    private String[] supportedPlatforms = new String[0];

    @Column(nullable = false, length = 240)
    private String title;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String description;

    @Column(name = "current_version", nullable = false, length = 32)
    private String currentVersion = "v1.0.0";

    @Column(name = "forked_from_id")
    private UUID forkedFromId;

    @Column(name = "copy_count", nullable = false)
    private int copyCount = 0;

    @Column(name = "download_count", nullable = false)
    private int downloadCount = 0;

    @Column(name = "fork_count", nullable = false)
    private int forkCount = 0;

    @Column(name = "moderation_status", nullable = false, length = 24)
    private String moderationStatus = "PENDING";

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public User getOwner() { return owner; }
    public void setOwner(User owner) { this.owner = owner; }
    public UUID getLinkedPostId() { return linkedPostId; }
    public void setLinkedPostId(UUID linkedPostId) { this.linkedPostId = linkedPostId; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getResourceType() { return resourceType; }
    public void setResourceType(String resourceType) { this.resourceType = resourceType; }
    public String[] getSupportedPlatforms() { return supportedPlatforms; }
    public void setSupportedPlatforms(String[] supportedPlatforms) { this.supportedPlatforms = supportedPlatforms; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getDescription() { return description; }
    public void setDescription(String description) { this.description = description; }
    public String getCurrentVersion() { return currentVersion; }
    public void setCurrentVersion(String currentVersion) { this.currentVersion = currentVersion; }
    public UUID getForkedFromId() { return forkedFromId; }
    public void setForkedFromId(UUID forkedFromId) { this.forkedFromId = forkedFromId; }
    public int getCopyCount() { return copyCount; }
    public void setCopyCount(int copyCount) { this.copyCount = copyCount; }
    public int getDownloadCount() { return downloadCount; }
    public void setDownloadCount(int downloadCount) { this.downloadCount = downloadCount; }
    public int getForkCount() { return forkCount; }
    public void setForkCount(int forkCount) { this.forkCount = forkCount; }
    public String getModerationStatus() { return moderationStatus; }
    public void setModerationStatus(String moderationStatus) { this.moderationStatus = moderationStatus; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
