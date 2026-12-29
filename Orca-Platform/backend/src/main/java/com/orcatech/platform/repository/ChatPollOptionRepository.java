package com.orcatech.platform.repository;

import com.orcatech.platform.entity.ChatPollOption;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ChatPollOptionRepository extends JpaRepository<ChatPollOption, UUID> {
    List<ChatPollOption> findAllByPollIdOrderByDisplayOrderAsc(UUID pollId);
}
