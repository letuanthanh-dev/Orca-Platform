package com.orcatech.platform.repository;

import com.orcatech.platform.entity.QaAnswer;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface QaAnswerRepository extends JpaRepository<QaAnswer, UUID> {
    List<QaAnswer> findAllByQuestionIdOrderByAcceptedDescVoteScoreDescCreatedAtAsc(UUID questionId);
}
