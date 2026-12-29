package com.orcatech.platform.dto;

import java.time.OffsetDateTime;
import java.util.UUID;

public final class MediaDtos {
    public record MediaUploadResponse(
            UUID id,
            String url,
            String originalFilename,
            String mimeType,
            long fileSizeBytes,
            String sha256Checksum,
            OffsetDateTime createdAt
    ) {}
}
