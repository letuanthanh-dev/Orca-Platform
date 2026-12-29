package com.orcatech.platform.repository;

import com.orcatech.platform.entity.QaQuestion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface QaQuestionRepository extends JpaRepository<QaQuestion, UUID> {
    List<QaQuestion> findAllByOrderByCreatedAtDesc();
}
