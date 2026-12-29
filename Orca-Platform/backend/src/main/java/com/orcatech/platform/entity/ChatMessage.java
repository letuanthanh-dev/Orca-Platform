package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "chat_messages")
public class ChatMessage {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "room_id", nullable = false)
    private UUID roomId;

    @ManyToOne(fetch = FetchType.EAGER)
    @JoinColumn(name = "sender_id", nullable = false)
    private User sender;

    @Column(nullable = false, columnDefinition = "TEXT")
    private String content = "";

    @Column(name = "reply_to_id")
    private UUID replyToId;

    @Column(name = "attached_mcp_resource_id")
    private UUID attachedMcpResourceId;

    @Column(name = "origin_post_id")
    private UUID originPostId;

    @Column(name = "is_pinned", nullable = false)
    private boolean pinned = false;

    @Column(name = "sent_at", nullable = false)
    private OffsetDateTime sentAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public UUID getRoomId() { return roomId; }
    public void setRoomId(UUID roomId) { this.roomId = roomId; }
    public User getSender() { return sender; }
    public void setSender(User sender) { this.sender = sender; }
    public String getContent() { return content; }
    public void setContent(String content) { this.content = content; }
    public UUID getReplyToId() { return replyToId; }
    public void setReplyToId(UUID replyToId) { this.replyToId = replyToId; }
    public UUID getAttachedMcpResourceId() { return attachedMcpResourceId; }
    public void setAttachedMcpResourceId(UUID id) { this.attachedMcpResourceId = id; }
    public UUID getOriginPostId() { return originPostId; }
    public void setOriginPostId(UUID id) { this.originPostId = id; }
    public boolean isPinned() { return pinned; }
    public void setPinned(boolean pinned) { this.pinned = pinned; }
    public OffsetDateTime getSentAt() { return sentAt; }
}
