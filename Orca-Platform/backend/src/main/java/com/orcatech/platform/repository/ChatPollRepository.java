package com.orcatech.platform.repository;

import com.orcatech.platform.entity.ChatPoll;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface ChatPollRepository extends JpaRepository<ChatPoll, UUID> {
    Optional<ChatPoll> findByMessageId(UUID messageId);
    List<ChatPoll> findAllByRoomId(UUID roomId);
}
