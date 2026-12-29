package com.orcatech.platform.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "posts")
public class Post {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "category_id", nullable = false)
    private Category category;

    @Column(nullable = false, unique = true, length = 220)
    private String slug;

    @Column(name = "post_type", nullable = false, length = 32)
    private String postType;

    @Column(name = "audience_tier", nullable = false, length = 24)
    private String audienceTier = "APPLIED";

    @Column(name = "is_admin_foundation", nullable = false)
    private boolean adminFoundation = false;

    @Column(nullable = false, length = 260)
    private String title;

    @Column(name = "title_en", length = 260)
    private String titleEn;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String summary;

    @Column(name = "summary_en", columnDefinition = "TEXT")
    private String summaryEn;

    @Column(name = "content_markdown", nullable = false, columnDefinition = "TEXT")
    private String contentMarkdown;

    @Column(name = "content_markdown_en", columnDefinition = "TEXT")
    private String contentMarkdownEn;

    @Column(name = "cover_media_id")
    private UUID coverMediaId;

    @Column(name = "cover_image_url", columnDefinition = "TEXT")
    private String coverImageUrl;

    @Column(name = "cover_caption_vi", length = 300)
    private String coverCaptionVi;

    @Column(name = "cover_caption_en", length = 300)
    private String coverCaptionEn;

    @Column(name = "shared_url", columnDefinition = "TEXT")
    private String sharedUrl;

    @JdbcTypeCode(SqlTypes.ARRAY)
    @Column(name = "topic_tags", columnDefinition = "text[]", nullable = false)
    private String[] topicTags = new String[0];

    @Column(name = "mod_badge", nullable = false, length = 80)
    private String modBadge = "PostgreSQL 3NF Verified";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "toc_json", nullable = false, columnDefinition = "jsonb")
    private String tocJson = "[]";

    @Column(name = "reading_time_minutes", nullable = false)
    private short readingTimeMinutes = 5;

    @Column(name = "view_count", nullable = false)
    private int viewCount = 0;

    @Column(name = "reaction_count", nullable = false)
    private int reactionCount = 0;

    @Column(name = "comment_count", nullable = false)
    private int commentCount = 0;

    @Column(nullable = false, length = 24)
    private String status = "PUBLISHED";

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }
    public Category getCategory() { return category; }
    public void setCategory(Category category) { this.category = category; }
    public String getSlug() { return slug; }
    public void setSlug(String slug) { this.slug = slug; }
    public String getPostType() { return postType; }
    public void setPostType(String postType) { this.postType = postType; }
    public String getAudienceTier() { return audienceTier; }
    public void setAudienceTier(String audienceTier) { this.audienceTier = audienceTier; }
    public boolean isAdminFoundation() { return adminFoundation; }
    public void setAdminFoundation(boolean adminFoundation) { this.adminFoundation = adminFoundation; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getTitleEn() { return titleEn; }
    public void setTitleEn(String titleEn) { this.titleEn = titleEn; }
    public String getSummary() { return summary; }
    public void setSummary(String summary) { this.summary = summary; }
    public String getSummaryEn() { return summaryEn; }
    public void setSummaryEn(String summaryEn) { this.summaryEn = summaryEn; }
    public String getContentMarkdown() { return contentMarkdown; }
    public void setContentMarkdown(String contentMarkdown) { this.contentMarkdown = contentMarkdown; }
    public String getContentMarkdownEn() { return contentMarkdownEn; }
    public void setContentMarkdownEn(String contentMarkdownEn) { this.contentMarkdownEn = contentMarkdownEn; }
    public UUID getCoverMediaId() { return coverMediaId; }
    public void setCoverMediaId(UUID coverMediaId) { this.coverMediaId = coverMediaId; }
    public String getCoverImageUrl() { return coverImageUrl; }
    public void setCoverImageUrl(String coverImageUrl) { this.coverImageUrl = coverImageUrl; }
    public String getCoverCaptionVi() { return coverCaptionVi; }
    public void setCoverCaptionVi(String coverCaptionVi) { this.coverCaptionVi = coverCaptionVi; }
    public String getCoverCaptionEn() { return coverCaptionEn; }
    public void setCoverCaptionEn(String coverCaptionEn) { this.coverCaptionEn = coverCaptionEn; }
    public String getSharedUrl() { return sharedUrl; }
    public void setSharedUrl(String sharedUrl) { this.sharedUrl = sharedUrl; }
    public String[] getTopicTags() { return topicTags; }
    public void setTopicTags(String[] topicTags) { this.topicTags = topicTags != null ? topicTags : new String[0]; }
    public String getModBadge() { return modBadge; }
    public void setModBadge(String modBadge) { this.modBadge = modBadge != null ? modBadge : "PostgreSQL 3NF Verified"; }
    public String getTocJson() { return tocJson; }
    public void setTocJson(String tocJson) { this.tocJson = tocJson; }
    public short getReadingTimeMinutes() { return readingTimeMinutes; }
    public void setReadingTimeMinutes(short readingTimeMinutes) { this.readingTimeMinutes = readingTimeMinutes; }
    public int getViewCount() { return viewCount; }
    public void setViewCount(int viewCount) { this.viewCount = viewCount; }
    public int getReactionCount() { return reactionCount; }
    public void setReactionCount(int reactionCount) { this.reactionCount = reactionCount; }
    public int getCommentCount() { return commentCount; }
    public void setCommentCount(int commentCount) { this.commentCount = commentCount; }
    public String getStatus() { return status; }
    public void setStatus(String status) { this.status = status; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}
