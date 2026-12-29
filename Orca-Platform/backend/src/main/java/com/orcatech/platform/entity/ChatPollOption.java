package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "chat_poll_options")
public class ChatPollOption {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "poll_id", nullable = false)
    private ChatPoll poll;

    @Column(name = "option_label", nullable = false, length = 160)
    private String optionLabel;

    @Column(name = "display_order", nullable = false)
    private short displayOrder = 0;

    @Column(name = "vote_count", nullable = false)
    private int voteCount = 0;

    public UUID getId() { return id; }
    public void setPoll(ChatPoll poll) { this.poll = poll; }
    public String getOptionLabel() { return optionLabel; }
    public void setOptionLabel(String optionLabel) { this.optionLabel = optionLabel; }
    public short getDisplayOrder() { return displayOrder; }
    public void setDisplayOrder(short displayOrder) { this.displayOrder = displayOrder; }
    public int getVoteCount() { return voteCount; }
    public void setVoteCount(int voteCount) { this.voteCount = voteCount; }
}
