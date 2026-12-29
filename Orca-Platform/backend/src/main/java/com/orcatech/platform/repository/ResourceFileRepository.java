package com.orcatech.platform.repository;

import com.orcatech.platform.entity.ResourceFile;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.Optional;
import java.util.UUID;

public interface ResourceFileRepository extends JpaRepository<ResourceFile, UUID> {
    Optional<ResourceFile> findFirstByResourceVersionId(UUID resourceVersionId);
}
