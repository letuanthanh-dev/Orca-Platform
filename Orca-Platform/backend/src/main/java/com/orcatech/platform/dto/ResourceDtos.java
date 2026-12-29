package com.orcatech.platform.dto;

import jakarta.validation.constraints.NotBlank;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class ResourceDtos {
    public record CreateResourceRequest(
            @NotBlank String resourceType,
            List<String> supportedPlatforms,
            @NotBlank String title,
            @NotBlank String description,
            @NotBlank String versionNumber,
            String changelog,
            @NotBlank String inlineSnippet,
            UUID linkedPostId
    ) {
        public CreateResourceRequest(
                String resourceType,
                List<String> supportedPlatforms,
                String title,
                String description,
                String versionNumber,
                String changelog,
                String inlineSnippet
        ) {
            this(resourceType, supportedPlatforms, title, description, versionNumber, changelog, inlineSnippet, null);
        }
    }

    public record ForkResourceRequest(
            String changelog,
            String inlineSnippet
    ) {}

    public record ResourceVersionDto(
            String versionNumber,
            String changelog,
            String inlineSnippet,
            OffsetDateTime createdAt
    ) {}

    public record ModerationDecisionRequest(
            @NotBlank String decision,
            @NotBlank String reviewNotes
    ) {}

    public record ResourceResponse(
            UUID id,
            UUID ownerId,
            UUID linkedPostId,
            String ownerName,
            String slug,
            String resourceType,
            List<String> supportedPlatforms,
            String title,
            String description,
            String currentVersion,
            String inlineSnippet,
            String moderationStatus,
            int copyCount,
            int downloadCount,
            int forkCount,
            String sha256Checksum,
            Long zipSizeBytes,
            OffsetDateTime createdAt
    ) {}
}
