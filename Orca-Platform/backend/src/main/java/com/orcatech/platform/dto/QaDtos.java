package com.orcatech.platform.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.UUID;

public final class QaDtos {
    public record CreateQuestionRequest(
            UUID relatedPostId,
            String categoryTag,
            @NotBlank String title,
            String titleEn,
            @NotBlank String bodyMarkdown,
            String bodyMarkdownEn
    ) {
        public CreateQuestionRequest(UUID relatedPostId, String title, String bodyMarkdown) {
            this(relatedPostId, "Full-Stack & AI", title, null, bodyMarkdown, null);
        }
    }

    public record CreateAnswerRequest(
            @NotBlank String bodyMarkdown,
            String bodyMarkdownEn
    ) {
        public CreateAnswerRequest(String bodyMarkdown) {
            this(bodyMarkdown, null);
        }
    }

    public record VoteRequest(short voteValue) {}
}
