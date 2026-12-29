package com.orcatech.platform.repository;

import com.orcatech.platform.entity.CopilotAnalysisLog;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface CopilotAnalysisLogRepository extends JpaRepository<CopilotAnalysisLog, UUID> {}
