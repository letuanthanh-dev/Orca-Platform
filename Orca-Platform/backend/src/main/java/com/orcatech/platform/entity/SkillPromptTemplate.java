package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "skill_prompt_templates")
public class SkillPromptTemplate {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "creator_id")
    private UUID creatorId;

    @Column(name = "target_agent", nullable = false, length = 40)
    private String targetAgent;

    @Column(nullable = false, length = 200)
    private String topic;

    @Column(name = "compiled_prompt", nullable = false, columnDefinition = "TEXT")
    private String compiledPrompt;

    @Column(name = "copy_count", nullable = false)
    private int copyCount = 1;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public UUID getCreatorId() { return creatorId; }
    public void setCreatorId(UUID creatorId) { this.creatorId = creatorId; }
    public String getTargetAgent() { return targetAgent; }
    public void setTargetAgent(String targetAgent) { this.targetAgent = targetAgent; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getCompiledPrompt() { return compiledPrompt; }
    public void setCompiledPrompt(String compiledPrompt) { this.compiledPrompt = compiledPrompt; }
    public int getCopyCount() { return copyCount; }
    public void setCopyCount(int copyCount) { this.copyCount = copyCount; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
