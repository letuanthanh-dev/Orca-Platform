package com.orcatech.platform.repository;

import com.orcatech.platform.entity.ChatPollVote;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ChatPollVoteRepository extends JpaRepository<ChatPollVote, ChatPollVote.ChatPollVoteId> {
    List<ChatPollVote> findAllByPollIdAndUserId(UUID pollId, UUID userId);
    long countByOptionId(UUID optionId);
}
