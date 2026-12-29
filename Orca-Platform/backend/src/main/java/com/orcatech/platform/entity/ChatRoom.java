package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "chat_rooms")
public class ChatRoom {
    @Column(name = "is_community", nullable = false)
    private boolean community;
    public boolean isCommunity() { return community; }
    public void setCommunity(boolean value) { community = value; }

    @Transient private java.util.List<UUID> memberIds = java.util.List.of();
    public java.util.List<UUID> getMemberIds() { return memberIds; }
    public void setMemberIds(java.util.List<UUID> value) { memberIds = value; }

    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @Column(name = "room_type", nullable = false, length = 16)
    private String roomType;

    @Column(length = 120)
    private String name;

    @Column(name = "name_en", length = 120)
    private String nameEn;

    @Column(length = 260)
    private String topic;

    @Column(name = "topic_en", length = 260)
    private String topicEn;

    @Column(name = "icon_code", length = 4)
    private String iconCode = "OR";

    @Column(name = "avatar_gradient", nullable = false, length = 80)
    private String avatarGradient = "from-sky-400 via-blue-500 to-indigo-600";

    @Column(name = "created_by", nullable = false)
    private UUID createdBy;

    @Column(name = "created_at", nullable = false)
    private OffsetDateTime createdAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public void setId(UUID id) { this.id = id; }
    public String getRoomType() { return roomType; }
    public void setRoomType(String roomType) { this.roomType = roomType; }
    public String getName() { return name; }
    public void setName(String name) { this.name = name; }
    public String getNameEn() { return nameEn; }
    public void setNameEn(String nameEn) { this.nameEn = nameEn; }
    public String getTopic() { return topic; }
    public void setTopic(String topic) { this.topic = topic; }
    public String getTopicEn() { return topicEn; }
    public void setTopicEn(String topicEn) { this.topicEn = topicEn; }
    public String getIconCode() { return iconCode; }
    public void setIconCode(String iconCode) { this.iconCode = iconCode; }
    public String getAvatarGradient() { return avatarGradient; }
    public void setAvatarGradient(String avatarGradient) {
        this.avatarGradient = (avatarGradient != null && !avatarGradient.isBlank())
                ? avatarGradient
                : "from-sky-400 via-blue-500 to-indigo-600";
    }
    public UUID getCreatedBy() { return createdBy; }
    public void setCreatedBy(UUID createdBy) { this.createdBy = createdBy; }
    public OffsetDateTime getCreatedAt() { return createdAt; }
}
