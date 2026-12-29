package com.orcatech.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import java.util.List;
import java.util.UUID;

public final class MessengerDtos {
    public record CreateGroupRequest(
            @NotBlank @jakarta.validation.constraints.Size(max = 120) String name,
            @NotBlank @jakarta.validation.constraints.Size(max = 260) String topic,
            @jakarta.validation.constraints.Pattern(regexp = "[\\p{L}\\p{N} _-]{1,10}") String iconCode,
            String avatarGradient,
            List<UUID> memberIds
    ) {
        public CreateGroupRequest(String name, String topic, String iconCode, List<UUID> memberIds) {
            this(name, topic, iconCode, "from-sky-400 via-blue-500 to-indigo-600", memberIds);
        }
    }

    public record SendMessageRequest(
            @NotNull UUID roomId,
            @NotBlank @jakarta.validation.constraints.Size(max = 10000) String content,
            UUID replyToId,
            UUID attachedMcpResourceId,
            UUID originPostId
    ) {}

    public record CreatePollRequest(
            @NotNull UUID roomId,
            @NotBlank String question,
            boolean allowMultiple,
            boolean autoPin,
            @NotNull @jakarta.validation.constraints.Size(min = 2, max = 20) List<@NotBlank String> options
    ) {}

    public record ContributorSummaryDto(
            UUID id,
            String username,
            String email,
            String fullName,
            String headline,
            String badgeTitle,
            String statusText,
            String bio,
            String organization,
            String location,
            String skillsText,
            String githubUrl,
            String websiteUrl,
            String avatarUrl,
            String coverBannerUrl,
            String coverGradient,
            int reputationPoints,
            boolean isAdmin
    ) {
        public ContributorSummaryDto(
                UUID id,
                String username,
                String fullName,
                String headline,
                String badgeTitle,
                int reputationPoints
        ) {
            this(id, username, username + "@orcatech.vn", fullName, headline, badgeTitle,
                 null, null, null, null, null, null, null, null, null,
                 "from-cyan-500 via-sky-600 to-indigo-700", reputationPoints, "orca_admin".equalsIgnoreCase(username));
        }
    }
}
