package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.io.Serializable;
import java.time.OffsetDateTime;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "chat_poll_votes")
@IdClass(ChatPollVote.ChatPollVoteId.class)
public class ChatPollVote {
    @Id
    @Column(name = "option_id")
    private UUID optionId;

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "poll_id", nullable = false)
    private UUID pollId;

    @Column(name = "voted_at", nullable = false)
    private OffsetDateTime votedAt = OffsetDateTime.now();

    public ChatPollVote() {}
    public ChatPollVote(UUID pollId, UUID optionId, UUID userId) {
        this.pollId = pollId;
        this.optionId = optionId;
        this.userId = userId;
    }

    public UUID getPollId() { return pollId; }
    public UUID getOptionId() { return optionId; }
    public UUID getUserId() { return userId; }

    public static class ChatPollVoteId implements Serializable {
        private UUID optionId;
        private UUID userId;
        public ChatPollVoteId() {}
        public ChatPollVoteId(UUID optionId, UUID userId) { this.optionId = optionId; this.userId = userId; }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof ChatPollVoteId that)) return false;
            return Objects.equals(optionId, that.optionId) && Objects.equals(userId, that.userId);
        }
        @Override public int hashCode() { return Objects.hash(optionId, userId); }
    }
}
