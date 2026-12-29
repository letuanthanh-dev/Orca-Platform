package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "resource_versions")
public class ResourceVersion {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resource_id", nullable = false)
    private AiResource resource;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "author_id", nullable = false)
    private User author;

    @Column(name = "version_number", nullable = false, length = 32)
    private String versionNumber;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String changelog;

    @Column(name = "inline_snippet", nullable = false, columnDefinition = "TEXT")
    private String inlineSnippet;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public AiResource getResource() { return resource; }
    public void setResource(AiResource resource) { this.resource = resource; }
    public User getAuthor() { return author; }
    public void setAuthor(User author) { this.author = author; }
    public String getVersionNumber() { return versionNumber; }
    public void setVersionNumber(String versionNumber) { this.versionNumber = versionNumber; }
    public String getChangelog() { return changelog; }
    public void setChangelog(String changelog) { this.changelog = changelog; }
    public String getInlineSnippet() { return inlineSnippet; }
    public void setInlineSnippet(String inlineSnippet) { this.inlineSnippet = inlineSnippet; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
