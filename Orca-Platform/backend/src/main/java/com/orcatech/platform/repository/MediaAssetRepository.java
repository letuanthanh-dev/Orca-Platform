package com.orcatech.platform.repository;

import com.orcatech.platform.entity.MediaAsset;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface MediaAssetRepository extends JpaRepository<MediaAsset, UUID> {
    java.util.Optional<MediaAsset> findFirstByUploaderIdAndSha256Checksum(UUID uploaderId, String digest);
}
