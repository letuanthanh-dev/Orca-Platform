package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.io.Serializable;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "chat_room_members")
@IdClass(ChatRoomMember.ChatRoomMemberId.class)
public class ChatRoomMember {
    @Id
    @Column(name = "room_id")
    private UUID roomId;

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "member_role", nullable = false, length = 16)
    private String memberRole = "MEMBER";

    @Column(name = "joined_at", nullable = false)
    private OffsetDateTime joinedAt = OffsetDateTime.now();

    public ChatRoomMember() {}
    public ChatRoomMember(UUID roomId, UUID userId, String memberRole) {
        this.roomId = roomId;
        this.userId = userId;
        this.memberRole = memberRole;
    }

    public UUID getRoomId() { return roomId; }
    public UUID getUserId() { return userId; }
    public String getMemberRole() { return memberRole; }

    public static class ChatRoomMemberId implements Serializable {
        private UUID roomId;
        private UUID userId;
        public ChatRoomMemberId() {}
        public ChatRoomMemberId(UUID roomId, UUID userId) { this.roomId = roomId; this.userId = userId; }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof ChatRoomMemberId that)) return false;
            return Objects.equals(roomId, that.roomId) && Objects.equals(userId, that.userId);
        }
        @Override public int hashCode() { return Objects.hash(roomId, userId); }
    }
}
