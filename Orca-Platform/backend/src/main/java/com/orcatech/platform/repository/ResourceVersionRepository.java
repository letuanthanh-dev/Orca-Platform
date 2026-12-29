package com.orcatech.platform.repository;

import com.orcatech.platform.entity.ResourceVersion;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface ResourceVersionRepository extends JpaRepository<ResourceVersion, UUID> {
    List<ResourceVersion> findAllByResourceIdOrderByCreatedAtDesc(UUID resourceId);
}
