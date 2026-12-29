package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.io.Serializable;
import java.util.Objects;
import java.util.UUID;

@Entity
@Table(name = "qa_votes")
@IdClass(QaVote.QaVoteId.class)
public class QaVote {
    @Id
    @Column(name = "answer_id")
    private UUID answerId;

    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "vote_value", nullable = false)
    private short voteValue;

    public QaVote() {}
    public QaVote(UUID answerId, UUID userId, short voteValue) {
        this.answerId = answerId;
        this.userId = userId;
        this.voteValue = voteValue;
    }
    public UUID getAnswerId() { return answerId; }
    public UUID getUserId() { return userId; }
    public short getVoteValue() { return voteValue; }
    public void setVoteValue(short voteValue) { this.voteValue = voteValue; }

    public static class QaVoteId implements Serializable {
        private UUID answerId;
        private UUID userId;
        public QaVoteId() {}
        public QaVoteId(UUID answerId, UUID userId) { this.answerId = answerId; this.userId = userId; }
        @Override public boolean equals(Object o) {
            if (this == o) return true;
            if (!(o instanceof QaVoteId that)) return false;
            return Objects.equals(answerId, that.answerId) && Objects.equals(userId, that.userId);
        }
        @Override public int hashCode() { return Objects.hash(answerId, userId); }
    }
}
