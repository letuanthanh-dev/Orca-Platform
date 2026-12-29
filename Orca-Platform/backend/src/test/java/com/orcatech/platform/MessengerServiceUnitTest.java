package com.orcatech.platform;

import com.orcatech.platform.dto.MessengerDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.MessengerService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class MessengerServiceUnitTest {
    @Mock private ChatRoomRepository roomRepository;
    @Mock private ChatMessageRepository messageRepository;
    @Mock private ChatPollRepository pollRepository;
    @Mock private FriendshipRepository friendshipRepository;
    @Mock private UserRepository userRepository;

    @Mock private ChatRoomMemberRepository members;
    @Mock private ChatPollOptionRepository options;
    @Mock private ChatPollVoteRepository votes;
    private MessengerService messengerService;

    private void allowCommunity(UUID id) {
        ChatRoom group = new ChatRoom();
        group.setRoomType("GROUP");
        group.setCommunity(true);
        when(roomRepository.findById(id)).thenReturn(Optional.of(group));
    }

    @BeforeEach
    void setUp() {
        messengerService = new MessengerService(roomRepository, members, messageRepository, pollRepository, options, votes, friendshipRepository, userRepository);
    }

    private OrcaUserPrincipal principal(UUID id) {
        User u = new User();
        u.setId(id);
        u.setUsername("member_" + id.toString().substring(0, 4));
        u.setEmail(u.getUsername() + "@orcatech.vn");
        u.setPasswordHash("h");
        u.setRoles(Set.of(new Role((short) 3, "ROLE_MEMBER", "Member")));
        return new OrcaUserPrincipal(u);
    }

    @Test
    void sendOrAcceptFriendRequest_rejectsSelfFriendship() {
        UUID selfId = UUID.randomUUID();
        assertThrows(IllegalArgumentException.class,
                () -> messengerService.sendOrAcceptFriendRequest(principal(selfId), selfId));
    }

    @Test
    void sendOrAcceptFriendRequest_autoAcceptsReversePendingRequest() {
        UUID u1 = UUID.randomUUID();
        UUID u2 = UUID.randomUUID();
        Friendship existing = new Friendship();
        existing.setRequesterId(u1);
        existing.setAddresseeId(u2);
        existing.setStatus("PENDING");

        when(friendshipRepository.findByRequesterIdAndAddresseeId(u2, u1)).thenReturn(Optional.empty());
        when(friendshipRepository.findByRequesterIdAndAddresseeId(u1, u2)).thenReturn(Optional.of(existing));
        when(friendshipRepository.save(any(Friendship.class))).thenAnswer(i -> i.getArgument(0));

        Friendship res = messengerService.sendOrAcceptFriendRequest(principal(u2), u1);
        assertSame(existing, res);
        assertEquals("ACCEPTED", res.getStatus());
    }

    @Test
    void sendMessage_persistsQuoteReplyAndAttachedMcpResource() {
        UUID senderId = UUID.randomUUID();
        UUID roomId = UUID.randomUUID();
        UUID replyId = UUID.randomUUID();
        UUID mcpId = UUID.randomUUID();
        User u = new User();
        u.setId(senderId);

        allowCommunity(roomId);
        when(messageRepository.existsByIdAndRoomId(replyId, roomId)).thenReturn(true);
        when(userRepository.findById(senderId)).thenReturn(Optional.of(u));
        when(messageRepository.save(any(ChatMessage.class))).thenAnswer(i -> i.getArgument(0));

        ChatMessage msg = messengerService.sendMessage(
                principal(senderId),
                new SendMessageRequest(roomId, "Đã test MCP Server v2.0!", replyId, mcpId, null)
        );
        assertEquals(replyId, msg.getReplyToId());
        assertEquals(mcpId, msg.getAttachedMcpResourceId());
    }

    @Test
    void togglePinMessage_updatesPinnedFlag() {
        ChatMessage msg = new ChatMessage();
        msg.setId(UUID.randomUUID());
        msg.setPinned(false);
        msg.setRoomId(UUID.randomUUID());
        allowCommunity(msg.getRoomId());
        when(messageRepository.findById(msg.getId())).thenReturn(Optional.of(msg));
        when(messageRepository.save(any(ChatMessage.class))).thenAnswer(i -> i.getArgument(0));

        ChatMessage pinned = messengerService.togglePinMessage(principal(UUID.randomUUID()), msg.getId(), true);
        assertTrue(pinned.isPinned());
    }

    @Test
    void createPollInRoom_requiresAtLeastTwoOptions() {
        UUID senderId = UUID.randomUUID();
        UUID roomId = UUID.randomUUID();
        assertThrows(IllegalArgumentException.class, () -> messengerService.createPollInRoom(
                principal(senderId),
                new CreatePollRequest(roomId, "Chỉ 1 lựa chọn?", false, true, List.of("Duy nhất"))
        ));
    }

    @Test
    void privateRoomDeniesNonMemberReadAndWrite() {
        UUID id = UUID.randomUUID();
        ChatRoom dm = new ChatRoom();
        dm.setRoomType("DIRECT");
        when(roomRepository.findById(id)).thenReturn(Optional.of(dm));
        OrcaUserPrincipal stranger = principal(UUID.randomUUID());
        var forbidden = com.orcatech.platform.exception.ForbiddenOperationException.class;
        assertThrows(forbidden, () -> messengerService.searchMessagesInRoom(stranger, id, ""));
        assertThrows(forbidden, () -> messengerService.listPollsInRoom(stranger, id));
        assertThrows(forbidden, () -> messengerService.sendMessage(stranger,
                new SendMessageRequest(id, "test", null, null, null)));
        org.mockito.Mockito.verifyNoInteractions(messageRepository, pollRepository);
    }

    @Test
    void privateGroupRequiresMembership() {
        UUID roomId = UUID.randomUUID();
        ChatRoom group = new ChatRoom();
        group.setRoomType("GROUP");
        when(roomRepository.findById(roomId)).thenReturn(Optional.of(group));
        var member = principal(UUID.randomUUID());
        when(members.existsByRoomIdAndUserId(roomId, member.getId())).thenReturn(true);
        assertDoesNotThrow(() -> messengerService.requireRoomAccess(member, roomId));
        assertThrows(com.orcatech.platform.exception.ForbiddenOperationException.class,
                () -> messengerService.requireRoomAccess(null, roomId));
    }

    @Test
    void replyMustBelongToSameRoom() {
        UUID roomId = UUID.randomUUID();
        allowCommunity(roomId);
        assertThrows(IllegalArgumentException.class, () -> messengerService.sendMessage(
                principal(UUID.randomUUID()), new SendMessageRequest(roomId, "test", UUID.randomUUID(), null, null)));
        org.mockito.Mockito.verify(messageRepository, org.mockito.Mockito.never()).save(any());
    }
}
