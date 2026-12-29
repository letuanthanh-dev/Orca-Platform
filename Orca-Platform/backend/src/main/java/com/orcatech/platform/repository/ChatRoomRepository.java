package com.orcatech.platform.repository;

import com.orcatech.platform.entity.ChatRoom;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface ChatRoomRepository extends JpaRepository<ChatRoom, UUID> {
    @org.springframework.data.jpa.repository.Query("""
        select r from ChatRoom r
        where (r.community = true and r.roomType = 'GROUP')
        or exists (select m.userId from ChatRoomMember m where m.roomId = r.id and m.userId = :uid)
        order by r.createdAt, r.id
        """)
    java.util.List<ChatRoom> findVisible(@org.springframework.data.repository.query.Param("uid") UUID uid);
}
