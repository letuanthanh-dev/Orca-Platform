package com.orcatech.platform.controller;

import com.orcatech.platform.dto.MessengerDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.MessengerService;
import jakarta.validation.Valid;
import org.springframework.messaging.handler.annotation.MessageMapping;
import org.springframework.messaging.handler.annotation.Payload;
import org.springframework.messaging.simp.SimpMessagingTemplate;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/messenger")
public class MessengerController {
    private final MessengerService messengerService;
    private final SimpMessagingTemplate messagingTemplate;

    public MessengerController(
            MessengerService messengerService,
            SimpMessagingTemplate messagingTemplate
    ) {
        this.messengerService = messengerService;
        this.messagingTemplate = messagingTemplate;
    }

    @GetMapping("/contributors")
    public List<ContributorSummaryDto> listContributors() {
        return messengerService.listContributors();
    }

    @GetMapping("/rooms")
    public List<ChatRoom> listRooms(@AuthenticationPrincipal OrcaUserPrincipal principal) {
        return messengerService.visibleRooms(principal);
    }

    @PostMapping("/direct/{targetUserId}")
    public ChatRoom openDirectRoom(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID targetUserId
    ) {
        return messengerService.getOrCreateDirectRoom(principal, targetUserId);
    }

    @PostMapping("/groups")
    public ChatRoom createGroup(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @Valid @RequestBody CreateGroupRequest request
    ) {
        return messengerService.createGroupRoom(principal, request);
    }

    @GetMapping("/friends")
    public List<Friendship> listFriends(@AuthenticationPrincipal OrcaUserPrincipal principal) {
        return messengerService.listUserFriendships(principal.getId());
    }

    @PostMapping("/friends/{targetUserId}")
    public Friendship requestOrAcceptFriend(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID targetUserId
    ) {
        return messengerService.sendOrAcceptFriendRequest(principal, targetUserId);
    }

    @GetMapping("/rooms/{roomId}/messages")
    public List<ChatMessage> getOrSearchMessages(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID roomId,
            @RequestParam(required = false) String q
    ) {
        return messengerService.searchMessagesInRoom(principal, roomId, q);
    }

    @GetMapping("/rooms/{roomId}/polls")
    public List<ChatPoll> getRoomPolls(@AuthenticationPrincipal OrcaUserPrincipal principal, @PathVariable UUID roomId) {
        return messengerService.listPollsInRoom(principal, roomId);
    }

    @PostMapping("/messages")
    public ChatMessage sendRestMessage(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @Valid @RequestBody SendMessageRequest request
    ) {
        ChatMessage saved = messengerService.sendMessage(principal, request);
        messagingTemplate.convertAndSend("/topic/rooms/" + request.roomId(), saved);
        return saved;
    }

    @PatchMapping("/messages/{messageId}/pin")
    public ChatMessage pinMessage(@AuthenticationPrincipal OrcaUserPrincipal principal, @PathVariable UUID messageId, @RequestParam boolean pinned) {
        ChatMessage updated = messengerService.togglePinMessage(principal, messageId, pinned);
        messagingTemplate.convertAndSend("/topic/rooms/" + updated.getRoomId() + "/pin", updated);
        return updated;
    }

    @PostMapping("/polls")
    public ChatPoll createPoll(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @Valid @RequestBody CreatePollRequest request
    ) {
        ChatPoll poll = messengerService.createPollInRoom(principal, request);
        messagingTemplate.convertAndSend("/topic/rooms/" + request.roomId() + "/polls", poll);
        return poll;
    }

    @PostMapping("/polls/{pollId}/options/{optionId}/vote")
    public ChatPoll votePoll(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID pollId,
            @PathVariable UUID optionId
    ) {
        ChatPoll updated = messengerService.voteOnPollOption(principal, pollId, optionId);
        messagingTemplate.convertAndSend("/topic/rooms/" + updated.getRoomId() + "/polls", updated);
        return updated;
    }

    @MessageMapping("/chat.send")
    public void handleStompMessage(@Valid @Payload SendMessageRequest payload, java.security.Principal user) {
        OrcaUserPrincipal principal = (OrcaUserPrincipal) ((org.springframework.security.core.Authentication) user).getPrincipal();
        ChatMessage saved = messengerService.sendMessage(principal, payload);
        messagingTemplate.convertAndSend("/topic/rooms/" + payload.roomId(), saved);
    }
}
