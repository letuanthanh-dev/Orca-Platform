package com.orcatech.platform.repository;

import com.orcatech.platform.entity.SkillPromptTemplate;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface SkillPromptTemplateRepository extends JpaRepository<SkillPromptTemplate, UUID> {}
