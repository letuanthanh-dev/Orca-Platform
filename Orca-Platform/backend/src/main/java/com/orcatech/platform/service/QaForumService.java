package com.orcatech.platform.service;

import com.orcatech.platform.dto.QaDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.exception.ForbiddenOperationException;
import com.orcatech.platform.exception.ResourceNotFoundException;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.util.UUID;

@Service
public class QaForumService {
    private final QaQuestionRepository questionRepository;
    private final QaAnswerRepository answerRepository;
    private final QaVoteRepository voteRepository;
    private final UserRepository userRepository;

    public QaForumService(
            QaQuestionRepository questionRepository,
            QaAnswerRepository answerRepository,
            QaVoteRepository voteRepository,
            UserRepository userRepository
    ) {
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
        this.voteRepository = voteRepository;
        this.userRepository = userRepository;
    }

    @Transactional
    public QaQuestion askQuestion(OrcaUserPrincipal actor, CreateQuestionRequest req) {
        User author = userRepository.findById(actor.getId()).orElseThrow();
        QaQuestion q = new QaQuestion();
        q.setAuthor(author);
        q.setRelatedPostId(req.relatedPostId());
        q.setCategoryTag(req.categoryTag());
        q.setTitle(req.title().trim());
        q.setTitleEn(req.titleEn() != null && !req.titleEn().isBlank() ? req.titleEn().trim() : req.title().trim());
        q.setBodyMarkdown(req.bodyMarkdown().trim());
        q.setBodyMarkdownEn(req.bodyMarkdownEn() != null && !req.bodyMarkdownEn().isBlank() ? req.bodyMarkdownEn().trim() : req.bodyMarkdown().trim());
        return questionRepository.save(q);
    }

    @Transactional
    public QaAnswer postAnswer(OrcaUserPrincipal actor, UUID questionId, CreateAnswerRequest req) {
        QaQuestion q = questionRepository.findById(questionId)
                .orElseThrow(() -> new ResourceNotFoundException("Câu hỏi không tồn tại."));
        User author = userRepository.findById(actor.getId()).orElseThrow();
        QaAnswer ans = new QaAnswer();
        ans.setQuestion(q);
        ans.setAuthor(author);
        ans.setBodyMarkdown(req.bodyMarkdown().trim());
        ans.setBodyMarkdownEn(req.bodyMarkdownEn() != null && !req.bodyMarkdownEn().isBlank() ? req.bodyMarkdownEn().trim() : req.bodyMarkdown().trim());
        QaAnswer saved = answerRepository.save(ans);
        q.setAnswersCount(q.getAnswersCount() + 1);
        questionRepository.save(q);
        return saved;
    }

    @Transactional
    public QaAnswer voteAnswer(OrcaUserPrincipal actor, UUID answerId, short voteValue) {
        if (voteValue != 1 && voteValue != -1) {
            throw new IllegalArgumentException("Giá trị vote chỉ nhận +1 hoặc -1.");
        }
        QaAnswer ans = answerRepository.findById(answerId)
                .orElseThrow(() -> new ResourceNotFoundException("Câu trả lời không tồn tại."));
        voteRepository.save(new QaVote(answerId, actor.getId(), voteValue));
        int recalculated = voteRepository.sumScoreByAnswerId(answerId);
        ans.setVoteScore(recalculated);
        return answerRepository.save(ans);
    }

    @Transactional
    public QaAnswer acceptAnswer(OrcaUserPrincipal actor, UUID answerId) {
        QaAnswer ans = answerRepository.findById(answerId)
                .orElseThrow(() -> new ResourceNotFoundException("Câu trả lời không tồn tại."));
        QaQuestion q = ans.getQuestion();
        if (!q.getAuthor().getId().equals(actor.getId()) && !actor.hasRole("ROLE_ADMIN")) {
            throw new ForbiddenOperationException("Chỉ người đặt câu hỏi mới có quyền đánh dấu câu trả lời được chấp nhận.");
        }
        ans.setAccepted(true);
        q.setResolved(true);
        questionRepository.save(q);
        return answerRepository.save(ans);
    }
}
