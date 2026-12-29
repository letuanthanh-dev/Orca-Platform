package com.orcatech.platform.service;

import com.orcatech.platform.dto.MessengerDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.exception.ResourceNotFoundException;
import com.orcatech.platform.exception.ForbiddenOperationException;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.Comparator;
import java.util.List;
import java.util.Optional;
import java.util.UUID;

@Service
public class MessengerService {
    private final ChatRoomRepository roomRepository;
    private final ChatRoomMemberRepository roomMemberRepository;
    private final ChatMessageRepository messageRepository;
    private final ChatPollRepository pollRepository;
    private final ChatPollOptionRepository pollOptionRepository;
    private final ChatPollVoteRepository pollVoteRepository;
    private final FriendshipRepository friendshipRepository;
    private final UserRepository userRepository;

    @Autowired
    public MessengerService(
            ChatRoomRepository roomRepository,
            ChatRoomMemberRepository roomMemberRepository,
            ChatMessageRepository messageRepository,
            ChatPollRepository pollRepository,
            ChatPollOptionRepository pollOptionRepository,
            ChatPollVoteRepository pollVoteRepository,
            FriendshipRepository friendshipRepository,
            UserRepository userRepository
    ) {
        this.roomRepository = roomRepository;
        this.roomMemberRepository = roomMemberRepository;
        this.messageRepository = messageRepository;
        this.pollRepository = pollRepository;
        this.pollOptionRepository = pollOptionRepository;
        this.pollVoteRepository = pollVoteRepository;
        this.friendshipRepository = friendshipRepository;
        this.userRepository = userRepository;
    }

    @Transactional(readOnly = true)
    public List<ChatRoom> visibleRooms(OrcaUserPrincipal actor) {
        List<ChatRoom> rooms = roomRepository.findVisible(actor == null ? null : actor.getId());
        if (actor != null) {
            for (ChatRoom room : rooms) {
                if (!room.isCommunity()) {
                    room.setMemberIds(roomMemberRepository.findAllByRoomId(room.getId()).stream()
                            .map(ChatRoomMember::getUserId).toList());
                }
            }
        }
        return rooms;
    }

    @Transactional(readOnly = true)
    public void requireRoomAccess(OrcaUserPrincipal actor, UUID roomId) {
        ChatRoom room = roomRepository.findById(roomId)
                .orElseThrow(() -> new ResourceNotFoundException("Phòng chat không tồn tại."));
        if (actor == null || !actor.isEnabled() ||
                (!("GROUP".equals(room.getRoomType()) && room.isCommunity())
                    && !roomMemberRepository.existsByRoomIdAndUserId(roomId, actor.getId()))) {
            throw new ForbiddenOperationException("Bạn không có quyền truy cập cuộc trò chuyện này.");
        }
    }

    @Transactional(readOnly = true)
    public List<ContributorSummaryDto> listContributors() {
        return userRepository.findAll().stream()
                .map(u -> {
                    UserProfile p = u.getProfile();
                    boolean isAdmin = u.getRoles().stream().anyMatch(r -> "ROLE_ADMIN".equals(r.getCode()));
                    return new ContributorSummaryDto(
                            u.getId(),
                            u.getUsername(),
                            null,
                            p != null ? p.getFullName() : u.getUsername(),
                            p != null ? p.getHeadline() : "Software Engineer",
                            p != null ? p.getBadgeTitle() : (isAdmin ? "QUẢN TRỊ VIÊN · ADMIN" : "Member"),
                            p != null ? p.getStatusText() : null,
                            p != null ? p.getBio() : null,
                            p != null ? p.getOrganization() : null,
                            p != null ? p.getLocation() : null,
                            p != null ? p.getSkillsText() : null,
                            p != null ? p.getGithubUrl() : null,
                            p != null ? p.getWebsiteUrl() : null,
                            p != null ? p.getAvatarUrl() : null,
                            p != null ? p.getCoverBannerUrl() : null,
                            p != null && p.getCoverGradient() != null ? p.getCoverGradient() : "from-cyan-500 via-sky-600 to-indigo-700",
                            p != null ? p.getReputationPoints() : 100,
                            isAdmin
                    );
                })
                .sorted(Comparator.comparingInt(ContributorSummaryDto::reputationPoints).reversed())
                .toList();
    }

    @Transactional(readOnly = true)
    public List<Friendship> listUserFriendships(UUID userId) {
        return friendshipRepository.findAllByRequesterIdOrAddresseeId(userId, userId);
    }

    @Transactional
    public Friendship sendOrAcceptFriendRequest(OrcaUserPrincipal actor, UUID targetUserId) {
        if (actor.getId().equals(targetUserId)) {
            throw new IllegalArgumentException("Không thể tự kết bạn với chính mình.");
        }
        Optional<Friendship> forward = friendshipRepository.findByRequesterIdAndAddresseeId(actor.getId(), targetUserId);
        if (forward.isPresent()) {
            return forward.get();
        }
        return friendshipRepository.findByRequesterIdAndAddresseeId(targetUserId, actor.getId())
                .map(reversePending -> {
                    reversePending.setStatus("ACCEPTED");
                    return friendshipRepository.save(reversePending);
                })
                .orElseGet(() -> {
                    Friendship f = new Friendship();
                    f.setRequesterId(actor.getId());
                    f.setAddresseeId(targetUserId);
                    f.setStatus("ACCEPTED");
                    return friendshipRepository.save(f);
                });
    }

    @Transactional
    public ChatRoom getOrCreateDirectRoom(OrcaUserPrincipal actor, UUID targetUserId) {
        if (actor.getId().equals(targetUserId)) throw new IllegalArgumentException("Chọn người nhận khác.");
        User target = userRepository.findById(targetUserId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy người dùng."));
        User me = userRepository.findById(actor.getId()).orElseThrow();

        if (roomMemberRepository != null) {
            for (ChatRoom r : roomRepository.findAll()) {
                if ("DIRECT".equals(r.getRoomType())
                        && roomMemberRepository.existsByRoomIdAndUserId(r.getId(), actor.getId())
                        && roomMemberRepository.existsByRoomIdAndUserId(r.getId(), targetUserId)) {
                    return r;
                }
            }
        }

        String targetName = target.getProfile() != null ? target.getProfile().getFullName() : target.getUsername();
        String meName = me.getProfile() != null ? me.getProfile().getFullName() : me.getUsername();

        ChatRoom dm = new ChatRoom();
        dm.setRoomType("DIRECT");
        dm.setName(meName + " ↔ " + targetName);
        dm.setTopic("Trò chuyện cá nhân 1–1 trên ORCA Messenger");
        dm.setIconCode(targetName.substring(0, Math.min(2, targetName.length())).toUpperCase());
        dm.setCreatedBy(actor.getId());
        ChatRoom saved = roomRepository.save(dm);

        if (roomMemberRepository != null) {
            roomMemberRepository.save(new ChatRoomMember(saved.getId(), actor.getId(), "OWNER"));
            if (!actor.getId().equals(targetUserId)) {
                roomMemberRepository.save(new ChatRoomMember(saved.getId(), targetUserId, "MEMBER"));
            }
        }
        return saved;
    }

    @Transactional
    public ChatRoom createGroupRoom(OrcaUserPrincipal actor, CreateGroupRequest req) {
        ChatRoom room = new ChatRoom();
        room.setRoomType("GROUP");
        room.setName(req.name().trim());
        room.setNameEn(req.name().trim());
        room.setTopic(req.topic().trim());
        room.setTopicEn(req.topic().trim());
        room.setAvatarGradient(DisplayInput.gradient(req.avatarGradient()));
        room.setIconCode(req.iconCode() != null && !req.iconCode().isBlank()
                ? req.iconCode().trim().toUpperCase().substring(0, Math.min(2, req.iconCode().trim().length()))
                : "GR");
        room.setCreatedBy(actor.getId());
        ChatRoom saved = roomRepository.save(room);

        if (roomMemberRepository != null) {
            roomMemberRepository.save(new ChatRoomMember(saved.getId(), actor.getId(), "OWNER"));
            if (req.memberIds() != null) {
                for (UUID mid : req.memberIds()) {
                    if (mid != null && !mid.equals(actor.getId()) && !roomMemberRepository.existsByRoomIdAndUserId(saved.getId(), mid)) {
                        roomMemberRepository.save(new ChatRoomMember(saved.getId(), mid, "MEMBER"));
                    }
                }
            }
        }
        return saved;
    }

    @Transactional
    public ChatMessage sendMessage(OrcaUserPrincipal actor, SendMessageRequest req) {
        requireRoomAccess(actor, req.roomId());
        if (req.replyToId() != null && !messageRepository.existsByIdAndRoomId(req.replyToId(), req.roomId())) {
            throw new IllegalArgumentException("Tin nhắn được trả lời phải thuộc cùng phòng.");
        }
        User sender = userRepository.findById(actor.getId()).orElseThrow();
        ChatMessage msg = new ChatMessage();
        msg.setRoomId(req.roomId());
        msg.setSender(sender);
        msg.setContent(req.content() != null ? req.content().trim() : "");
        msg.setReplyToId(req.replyToId());
        msg.setAttachedMcpResourceId(req.attachedMcpResourceId());
        msg.setOriginPostId(req.originPostId());
        return messageRepository.save(msg);
    }

    @Transactional
    public ChatMessage togglePinMessage(OrcaUserPrincipal actor, UUID messageId, boolean pinned) {
        ChatMessage msg = messageRepository.findById(messageId)
                .orElseThrow(() -> new ResourceNotFoundException("Tin nhắn không tồn tại."));
        requireRoomAccess(actor, msg.getRoomId());
        msg.setPinned(pinned);
        return messageRepository.save(msg);
    }

    @Transactional(readOnly = true)
    public List<ChatPoll> listPollsInRoom(OrcaUserPrincipal actor, UUID roomId) {
        requireRoomAccess(actor, roomId);
        return pollRepository.findAllByRoomId(roomId);
    }

    @Transactional
    public ChatPoll createPollInRoom(OrcaUserPrincipal actor, CreatePollRequest req) {
        if (req.options() == null || req.options().size() < 2) {
            throw new IllegalArgumentException("Cuộc bình chọn cần tối thiểu 2 phương án.");
        }
        requireRoomAccess(actor, req.roomId());
        User sender = userRepository.findById(actor.getId()).orElseThrow();
        ChatMessage hostMsg = new ChatMessage();
        hostMsg.setRoomId(req.roomId());
        hostMsg.setSender(sender);
        hostMsg.setContent("[POLL] " + req.question());
        hostMsg.setPinned(req.autoPin());
        ChatMessage savedMsg = messageRepository.save(hostMsg);

        ChatPoll poll = new ChatPoll();
        poll.setRoomId(req.roomId());
        poll.setMessageId(savedMsg.getId());
        poll.setCreatorId(actor.getId());
        poll.setQuestion(req.question().trim());
        poll.setAllowMultiple(req.allowMultiple());

        short order = 0;
        for (String label : req.options()) {
            ChatPollOption opt = new ChatPollOption();
            opt.setPoll(poll);
            opt.setOptionLabel(label.trim());
            opt.setDisplayOrder(order++);
            poll.getOptions().add(opt);
        }
        return pollRepository.save(poll);
    }

    @Transactional
    public ChatPoll voteOnPollOption(OrcaUserPrincipal actor, UUID pollId, UUID optionId) {
        ChatPoll poll = pollRepository.findById(pollId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy bình chọn."));
        requireRoomAccess(actor, poll.getRoomId());
        if (poll.getOptions().stream().noneMatch(opt -> optionId.equals(opt.getId()))) {
            throw new IllegalArgumentException("Phương án không thuộc bình chọn.");
        }
        ChatPollVote.ChatPollVoteId vid = new ChatPollVote.ChatPollVoteId(optionId, actor.getId());
        if (pollVoteRepository.existsById(vid)) {
            pollVoteRepository.deleteById(vid);
        } else {
            if (!poll.isAllowMultiple()) {
                List<ChatPollVote> prevVotes = pollVoteRepository.findAllByPollIdAndUserId(pollId, actor.getId());
                pollVoteRepository.deleteAll(prevVotes);
            }
            pollVoteRepository.save(new ChatPollVote(pollId, optionId, actor.getId()));
        }

        for (ChatPollOption opt : poll.getOptions()) {
            int cnt = (int) pollVoteRepository.countByOptionId(opt.getId());
            opt.setVoteCount(cnt);
            pollOptionRepository.save(opt);
        }
        return pollRepository.save(poll);
    }

    @Transactional(readOnly = true)
    public List<ChatMessage> searchMessagesInRoom(OrcaUserPrincipal actor, UUID roomId, String keyword) {
        requireRoomAccess(actor, roomId);
        if (keyword == null || keyword.isBlank()) {
            return messageRepository.findAllByRoomIdOrderBySentAtAsc(roomId);
        }
        return messageRepository.searchInRoom(roomId, keyword.trim());
    }
}
