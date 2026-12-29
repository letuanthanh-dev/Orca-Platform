package com.orcatech.platform.repository;

import com.orcatech.platform.entity.QaVote;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;
import java.util.UUID;

public interface QaVoteRepository extends JpaRepository<QaVote, QaVote.QaVoteId> {
    @Query(value = "SELECT COALESCE(SUM(vote_value), 0) FROM qa_votes WHERE answer_id = :answerId", nativeQuery = true)
    int sumScoreByAnswerId(@Param("answerId") UUID answerId);
}
