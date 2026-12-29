package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "qa_answers")
public class QaAnswer {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "question_id", nullable = false)
    private QaQuestion question;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(name = "body_markdown", nullable = false, columnDefinition = "TEXT")
    private String bodyMarkdown;

    @Column(name = "body_markdown_en", columnDefinition = "TEXT")
    private String bodyMarkdownEn;

    @Column(name = "is_accepted", nullable = false)
    private boolean accepted = false;

    @Column(name = "vote_score", nullable = false)
    private int voteScore = 0;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public QaQuestion getQuestion() { return question; }
    public void setQuestion(QaQuestion question) { this.question = question; }
    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }
    public String getBodyMarkdown() { return bodyMarkdown; }
    public void setBodyMarkdown(String bodyMarkdown) { this.bodyMarkdown = bodyMarkdown; }
    public String getBodyMarkdownEn() { return bodyMarkdownEn; }
    public void setBodyMarkdownEn(String bodyMarkdownEn) { this.bodyMarkdownEn = bodyMarkdownEn; }
    public boolean isAccepted() { return accepted; }
    public void setAccepted(boolean accepted) { this.accepted = accepted; }
    public int getVoteScore() { return voteScore; }
    public void setVoteScore(int voteScore) { this.voteScore = voteScore; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
    public String getAuthorFullName() {
        if (author == null) return "Thành viên ORCA";
        return author.getProfile() != null ? author.getProfile().getFullName() : author.getUsername();
    }
    public String getAuthorBadge() {
        if (author == null || author.getProfile() == null) return "Verified Responder";
        return author.getProfile().getBadgeTitle();
    }
    public UUID getAuthorId() {
        return author != null ? author.getId() : null;
    }
}
