package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "qa_questions")
public class QaQuestion {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(name = "related_post_id")
    private UUID relatedPostId;

    @Column(name = "category_tag", nullable = false, length = 64)
    private String categoryTag = "Full-Stack & AI";

    @Column(nullable = false, length = 260)
    private String title;

    @Column(name = "title_en", length = 260)
    private String titleEn;

    @Column(name = "body_markdown", nullable = false, columnDefinition = "TEXT")
    private String bodyMarkdown;

    @Column(name = "body_markdown_en", columnDefinition = "TEXT")
    private String bodyMarkdownEn;

    @Column(name = "is_resolved", nullable = false)
    private boolean resolved = false;

    @Column(name = "answers_count", nullable = false)
    private int answersCount = 0;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }
    public UUID getRelatedPostId() { return relatedPostId; }
    public void setRelatedPostId(UUID relatedPostId) { this.relatedPostId = relatedPostId; }
    public String getCategoryTag() { return categoryTag; }
    public void setCategoryTag(String categoryTag) { this.categoryTag = (categoryTag != null && !categoryTag.isBlank()) ? categoryTag : "Full-Stack & AI"; }
    public String getTitle() { return title; }
    public void setTitle(String title) { this.title = title; }
    public String getTitleEn() { return titleEn; }
    public void setTitleEn(String titleEn) { this.titleEn = titleEn; }
    public String getBodyMarkdown() { return bodyMarkdown; }
    public void setBodyMarkdown(String bodyMarkdown) { this.bodyMarkdown = bodyMarkdown; }
    public String getBodyMarkdownEn() { return bodyMarkdownEn; }
    public void setBodyMarkdownEn(String bodyMarkdownEn) { this.bodyMarkdownEn = bodyMarkdownEn; }
    public boolean isResolved() { return resolved; }
    public void setResolved(boolean resolved) { this.resolved = resolved; }
    public int getAnswersCount() { return answersCount; }
    public void setAnswersCount(int answersCount) { this.answersCount = answersCount; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public String getAuthorFullName() {
        if (author == null) return "Thành viên ORCA";
        return author.getProfile() != null ? author.getProfile().getFullName() : author.getUsername();
    }
    public UUID getAuthorId() {
        return author != null ? author.getId() : null;
    }
}
