package com.orcatech.platform.repository;

import com.orcatech.platform.entity.FocusTimerSession;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface FocusTimerSessionRepository extends JpaRepository<FocusTimerSession, UUID> {}
