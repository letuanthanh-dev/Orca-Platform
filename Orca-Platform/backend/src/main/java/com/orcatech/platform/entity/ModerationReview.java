package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "moderation_reviews")
public class ModerationReview {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resource_id", nullable = false)
    private AiResource resource;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "reviewer_id")
    private User reviewer;

    @Column(name = "layer1_file_guard_passed", nullable = false)
    private boolean layer1FileGuardPassed;

    @Column(name = "layer2_ai_engine", nullable = false, length = 48)
    private String layer2AiEngine;

    @Column(name = "layer2_risk_score", nullable = false, precision = 4, scale = 3)
    private BigDecimal layer2RiskScore = BigDecimal.ZERO;

    @Column(nullable = false, length = 24)
    private String decision;

    @Column(name = "review_notes", nullable = false, columnDefinition = "TEXT")
    private String reviewNotes;

    @Column(name = "reviewed_at", nullable = false)
    private OffsetDateTime reviewedAt = OffsetDateTime.now();

    public void setResource(AiResource resource) { this.resource = resource; }
    public void setReviewer(User reviewer) { this.reviewer = reviewer; }
    public void setLayer1FileGuardPassed(boolean passed) { this.layer1FileGuardPassed = passed; }
    public void setLayer2AiEngine(String engine) { this.layer2AiEngine = engine; }
    public void setLayer2RiskScore(BigDecimal score) { this.layer2RiskScore = score; }
    public void setDecision(String decision) { this.decision = decision; }
    public void setReviewNotes(String notes) { this.reviewNotes = notes; }
}
