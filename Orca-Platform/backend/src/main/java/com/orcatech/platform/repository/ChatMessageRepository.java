package com.orcatech.platform.repository;

import com.orcatech.platform.entity.ChatMessage;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.List;
import java.util.UUID;

public interface ChatMessageRepository extends JpaRepository<ChatMessage, UUID> {
    boolean existsByIdAndRoomId(UUID id, UUID roomId);
    List<ChatMessage> findAllByRoomIdOrderBySentAtAsc(UUID roomId);

    @Query(value = """
        SELECT * FROM chat_messages m
        WHERE m.room_id = :roomId
          AND m.search_vector @@ plainto_tsquery('simple', :keyword)
        ORDER BY m.sent_at ASC
        """, nativeQuery = true)
    List<ChatMessage> searchInRoom(@Param("roomId") UUID roomId, @Param("keyword") String keyword);
}
