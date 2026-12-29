package com.orcatech.platform.dto;

import jakarta.validation.constraints.NotBlank;
import java.util.UUID;

public final class WorkspaceDtos {
    public record UiPreferencePayload(
            String themeMode,
            String locale,
            Boolean ultraWide,
            String cityCode,
            String timezone,
            String liquidGlassJson,
            String vueGlassJson
    ) {}

    public record CopilotRequest(
            UUID postId,
            @NotBlank String analysisMode,
            String promptQuery,
            @NotBlank String responseText
    ) {}

    public record PromptLabRequest(
            @NotBlank String targetAgent,
            @NotBlank String topic,
            @NotBlank String compiledPrompt
    ) {}

    public record FocusSessionRequest(
            UUID relatedPostId,
            short durationMinutes,
            boolean completed
    ) {}
}
