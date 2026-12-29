package com.orcatech.platform.controller;

import com.orcatech.platform.dto.QaDtos.*;
import com.orcatech.platform.entity.QaAnswer;
import com.orcatech.platform.entity.QaQuestion;
import com.orcatech.platform.repository.QaAnswerRepository;
import com.orcatech.platform.repository.QaQuestionRepository;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.QaForumService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

import java.util.List;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1/qa")
public class QaController {
    private final QaForumService qaService;
    private final QaQuestionRepository questionRepository;
    private final QaAnswerRepository answerRepository;

    public QaController(QaForumService qaService, QaQuestionRepository questionRepository, QaAnswerRepository answerRepository) {
        this.qaService = qaService;
        this.questionRepository = questionRepository;
        this.answerRepository = answerRepository;
    }

    @GetMapping("/questions")
    public List<QaQuestion> listQuestions() {
        return questionRepository.findAllByOrderByCreatedAtDesc();
    }

    @GetMapping("/questions/{id}/answers")
    public List<QaAnswer> listAnswers(@PathVariable UUID id) {
        return answerRepository.findAllByQuestionIdOrderByAcceptedDescVoteScoreDescCreatedAtAsc(id);
    }

    @PostMapping("/questions")
    public ResponseEntity<QaQuestion> createQuestion(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @Valid @RequestBody CreateQuestionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(qaService.askQuestion(principal, request));
    }

    @PostMapping("/questions/{id}/answers")
    public ResponseEntity<QaAnswer> postAnswer(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID id,
            @Valid @RequestBody CreateAnswerRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED).body(qaService.postAnswer(principal, id, request));
    }

    @PostMapping("/answers/{answerId}/vote")
    public QaAnswer voteAnswer(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID answerId,
            @RequestBody VoteRequest request
    ) {
        return qaService.voteAnswer(principal, answerId, request.voteValue());
    }

    @PostMapping("/answers/{answerId}/accept")
    public QaAnswer acceptAnswer(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID answerId
    ) {
        return qaService.acceptAnswer(principal, answerId);
    }
}
