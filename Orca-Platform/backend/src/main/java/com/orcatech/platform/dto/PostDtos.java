package com.orcatech.platform.dto;

import jakarta.validation.constraints.NotBlank;
import jakarta.validation.constraints.NotNull;
import jakarta.validation.constraints.Size;
import java.time.OffsetDateTime;
import java.util.List;
import java.util.UUID;

public final class PostDtos {
    public record CreatePostRequest(
            @NotNull Integer categoryId,
            @NotBlank String postType,
            @NotBlank String audienceTier,
            @NotBlank @Size(min = 5, max = 260) String title,
            String titleEn,
            @NotBlank String summary,
            String summaryEn,
            @NotBlank String contentMarkdown,
            String contentMarkdownEn,
            UUID coverMediaId,
            String coverImageUrl,
            String coverCaptionVi,
            String coverCaptionEn,
            String sharedUrl,
            List<String> topicTags,
            String modBadge
    ) {
        public CreatePostRequest(
                Integer categoryId,
                String postType,
                String audienceTier,
                String title,
                String summary,
                String contentMarkdown
        ) {
            this(categoryId, postType, audienceTier, title, null, summary, null, contentMarkdown, null, null, null, null, null, null, List.of(), null);
        }

        public CreatePostRequest(
                Integer categoryId,
                String postType,
                String audienceTier,
                String title,
                String summary,
                String contentMarkdown,
                UUID coverMediaId,
                String coverImageUrl
        ) {
            this(categoryId, postType, audienceTier, title, null, summary, null, contentMarkdown, null, coverMediaId, coverImageUrl, null, null, null, List.of(), null);
        }
    }

    public record UpdatePostCoverRequest(
            UUID coverMediaId,
            String coverImageUrl
    ) {}

    public record PostResponse(
            UUID id,
            UUID authorId,
            String authorUsername,
            String authorFullName,
            String authorBadge,
            String categorySlug,
            String postType,
            String audienceTier,
            boolean isAdminFoundation,
            String slug,
            String title,
            String titleEn,
            String summary,
            String summaryEn,
            String contentMarkdown,
            String contentMarkdownEn,
            UUID coverMediaId,
            String coverImageUrl,
            String coverCaptionVi,
            String coverCaptionEn,
            String sharedUrl,
            List<String> topicTags,
            String modBadge,
            String tocJson,
            short readingTimeMinutes,
            int viewCount,
            int reactionCount,
            int commentCount,
            OffsetDateTime createdAt
    ) {}

    public record CommentRequest(@NotBlank String content) {}

    public record PostCommentResponse(
            UUID id,
            UUID postId,
            UUID authorId,
            String authorFullName,
            String authorBadge,
            String content,
            OffsetDateTime createdAt
    ) {}

    public record BookmarkProgressRequest(short readingProgressPct, String personalNote) {}
}
