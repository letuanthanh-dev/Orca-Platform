package com.orcatech.platform;

import com.orcatech.platform.dto.QaDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.exception.ForbiddenOperationException;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.QaForumService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.util.Optional;
import java.util.Set;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class QaForumVoteScoreUnitTest {
    @Mock private QaQuestionRepository questionRepository;
    @Mock private QaAnswerRepository answerRepository;
    @Mock private QaVoteRepository voteRepository;
    @Mock private UserRepository userRepository;

    private QaForumService qaService;

    @BeforeEach
    void setUp() {
        qaService = new QaForumService(questionRepository, answerRepository, voteRepository, userRepository);
    }

    private User user(UUID id, String role) {
        User u = new User();
        u.setId(id);
        u.setUsername("u_" + id.toString().substring(0, 4));
        u.setEmail(u.getUsername() + "@orcatech.vn");
        u.setPasswordHash("h");
        u.setRoles(Set.of(new Role((short) 3, role, role)));
        return u;
    }

    @Test
    void postAnswer_incrementsQuestionAnswersCount() {
        User asker = user(UUID.randomUUID(), "ROLE_MEMBER");
        User responder = user(UUID.randomUUID(), "ROLE_MEMBER");
        QaQuestion q = new QaQuestion();
        q.setId(UUID.randomUUID());
        q.setAuthor(asker);
        q.setAnswersCount(0);

        when(questionRepository.findById(q.getId())).thenReturn(Optional.of(q));
        when(userRepository.findById(responder.getId())).thenReturn(Optional.of(responder));
        when(answerRepository.save(any(QaAnswer.class))).thenAnswer(i -> i.getArgument(0));

        qaService.postAnswer(new OrcaUserPrincipal(responder), q.getId(), new CreateAnswerRequest("Dùng Read-Only Transaction."));
        assertEquals(1, q.getAnswersCount());
    }

    @Test
    void voteAnswer_recalculatesAggregateScoreIdempotently() {
        User voter = user(UUID.randomUUID(), "ROLE_MEMBER");
        QaAnswer ans = new QaAnswer();
        ans.setId(UUID.randomUUID());
        when(answerRepository.findById(ans.getId())).thenReturn(Optional.of(ans));
        when(voteRepository.sumScoreByAnswerId(ans.getId())).thenReturn(3);
        when(answerRepository.save(any(QaAnswer.class))).thenAnswer(i -> i.getArgument(0));

        QaAnswer updated = qaService.voteAnswer(new OrcaUserPrincipal(voter), ans.getId(), (short) 1);
        assertEquals(3, updated.getVoteScore());
    }

    @Test
    void voteAnswer_rejectsInvalidVoteMagnitude() {
        User voter = user(UUID.randomUUID(), "ROLE_MEMBER");
        assertThrows(IllegalArgumentException.class,
                () -> qaService.voteAnswer(new OrcaUserPrincipal(voter), UUID.randomUUID(), (short) 5));
    }

    @Test
    void acceptAnswer_allowsQuestionOwnerAndMarksQuestionResolved() {
        User asker = user(UUID.randomUUID(), "ROLE_MEMBER");
        QaQuestion q = new QaQuestion();
        q.setId(UUID.randomUUID());
        q.setAuthor(asker);
        QaAnswer ans = new QaAnswer();
        ans.setId(UUID.randomUUID());
        ans.setQuestion(q);

        when(answerRepository.findById(ans.getId())).thenReturn(Optional.of(ans));
        when(answerRepository.save(any(QaAnswer.class))).thenAnswer(i -> i.getArgument(0));

        QaAnswer accepted = qaService.acceptAnswer(new OrcaUserPrincipal(asker), ans.getId());
        assertTrue(accepted.isAccepted());
        assertTrue(q.isResolved());
    }

    @Test
    void acceptAnswer_blocksNonQuestionOwner() {
        User asker = user(UUID.randomUUID(), "ROLE_MEMBER");
        User stranger = user(UUID.randomUUID(), "ROLE_MEMBER");
        QaQuestion q = new QaQuestion();
        q.setAuthor(asker);
        QaAnswer ans = new QaAnswer();
        ans.setId(UUID.randomUUID());
        ans.setQuestion(q);

        when(answerRepository.findById(ans.getId())).thenReturn(Optional.of(ans));
        assertThrows(ForbiddenOperationException.class,
                () -> qaService.acceptAnswer(new OrcaUserPrincipal(stranger), ans.getId()));
    }
}
