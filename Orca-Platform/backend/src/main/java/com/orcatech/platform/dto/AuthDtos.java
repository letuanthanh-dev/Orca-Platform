package com.orcatech.platform.dto;

import jakarta.validation.constraints.Email;
import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.Size;
import java.util.List;
import java.util.UUID;

public final class AuthDtos {
    public record RegisterRequest(
            @NotBlank @jakarta.validation.constraints.Pattern(regexp = "[a-zA-Z0-9_.]{3,40}") String username,
            @NotBlank @Size(max = 255) @Email String email,
            @NotBlank @Size(min = 8, max = 72) String password,
            @NotBlank @Size(min = 2, max = 100) String fullName,
            @Size(max = 180) String headline
    ) {}

    public record LoginRequest(
            @NotBlank @Size(max = 255) String identifier,
            @NotBlank @Size(max = 72) String password
    ) {}

    public record UpdateProfileRequest(
            @Size(min = 3, max = 40) String username,
            @Size(min = 2, max = 100) String fullName,
            String headline,
            String badgeTitle,
            @Size(max = 160) String statusText,
            @Size(max = 10000) String bio,
            @Size(max = 160) String organization,
            @Size(max = 120) String location,
            @Size(max = 320) String skillsText,
            @Size(max = 255) String githubUrl,
            @Size(max = 255) String websiteUrl,
            String avatarUrl,
            String coverBannerUrl,
            @Size(max = 120) String coverGradient
    ) {}

    public record RefreshRequest(@NotBlank String refreshToken) {}

    public record UserSummaryDto(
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
            List<String> roles
    ) {
        public UserSummaryDto(
                UUID id,
                String username,
                String email,
                String fullName,
                String badgeTitle,
                int reputationPoints,
                List<String> roles
        ) {
            this(id, username, email, fullName, "AI & Software Builder", badgeTitle,
                 null, null, null, null, null, null, null, null, null,
                 "from-cyan-500 via-sky-600 to-indigo-700", reputationPoints, roles);
        }
    }

    public record AuthTokenResponse(
            String accessToken,
            String refreshToken,
            String tokenType,
            UserSummaryDto user
    ) {}
}
