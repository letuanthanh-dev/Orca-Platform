package com.orcatech.platform.controller;

import com.orcatech.platform.dto.WorkspaceDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.WorkspaceUtilitiesService;
import jakarta.validation.Valid;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;

@RestController
@RequestMapping("/api/v1/workspace")
public class WorkspaceController {
    private final WorkspaceUtilitiesService utilitiesService;

    public WorkspaceController(WorkspaceUtilitiesService utilitiesService) {
        this.utilitiesService = utilitiesService;
    }

    @GetMapping("/preferences")
    public UserUiPreference getMyPreferences(@AuthenticationPrincipal OrcaUserPrincipal principal) {
        return utilitiesService.getPreferences(principal);
    }

    @PutMapping("/preferences")
    public UserUiPreference saveMyPreferences(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @RequestBody UiPreferencePayload payload
    ) {
        return utilitiesService.upsertPreferences(principal, payload);
    }

    @PostMapping("/copilot")
    public ResponseEntity<CopilotAnalysisLog> logCopilot(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @Valid @RequestBody CopilotRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(utilitiesService.recordCopilotAnalysis(principal, request));
    }

    @PostMapping("/prompt-lab")
    public ResponseEntity<SkillPromptTemplate> logPromptLab(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @Valid @RequestBody PromptLabRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(utilitiesService.recordSkillPrompt(principal, request));
    }

    @PostMapping("/focus-sessions")
    public ResponseEntity<FocusTimerSession> logFocusSession(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @RequestBody FocusSessionRequest request
    ) {
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(utilitiesService.recordFocusSession(principal, request));
    }
}
