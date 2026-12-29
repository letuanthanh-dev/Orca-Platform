package com.orcatech.platform.service;

import com.orcatech.platform.dto.WorkspaceDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.time.OffsetDateTime;

@Service
public class WorkspaceUtilitiesService {
    private final UserUiPreferenceRepository preferenceRepository;
    private final CopilotAnalysisLogRepository copilotLogRepository;
    private final SkillPromptTemplateRepository promptTemplateRepository;
    private final FocusTimerSessionRepository focusSessionRepository;

    public WorkspaceUtilitiesService(
            UserUiPreferenceRepository preferenceRepository,
            CopilotAnalysisLogRepository copilotLogRepository,
            SkillPromptTemplateRepository promptTemplateRepository,
            FocusTimerSessionRepository focusSessionRepository
    ) {
        this.preferenceRepository = preferenceRepository;
        this.copilotLogRepository = copilotLogRepository;
        this.promptTemplateRepository = promptTemplateRepository;
        this.focusSessionRepository = focusSessionRepository;
    }

    @Transactional(readOnly = true)
    public UserUiPreference getPreferences(OrcaUserPrincipal actor) {
        return preferenceRepository.findById(actor.getId())
                .orElseGet(() -> {
                    UserUiPreference def = new UserUiPreference();
                    def.setUserId(actor.getId());
                    return def;
                });
    }

    @Transactional
    public UserUiPreference upsertPreferences(OrcaUserPrincipal actor, UiPreferencePayload req) {
        UserUiPreference pref = preferenceRepository.findById(actor.getId())
                .orElseGet(() -> {
                    UserUiPreference p = new UserUiPreference();
                    p.setUserId(actor.getId());
                    return p;
                });
        if (req.themeMode() != null) pref.setThemeMode("light".equalsIgnoreCase(req.themeMode()) ? "light" : "dark");
        if (req.locale() != null) pref.setLocale("en".equalsIgnoreCase(req.locale()) ? "en" : "vi");
        if (req.ultraWide() != null) pref.setUltraWide(req.ultraWide());
        if (req.cityCode() != null && !req.cityCode().isBlank()) pref.setCityCode(req.cityCode().trim());
        if (req.timezone() != null && !req.timezone().isBlank()) pref.setTimezone(req.timezone().trim());
        if (req.liquidGlassJson() != null && !req.liquidGlassJson().isBlank()) pref.setLiquidGlassJson(req.liquidGlassJson());
        if (req.vueGlassJson() != null && !req.vueGlassJson().isBlank()) pref.setVueGlassJson(req.vueGlassJson());
        pref.setUpdatedAt(OffsetDateTime.now());
        return preferenceRepository.save(pref);
    }

    @Transactional
    public CopilotAnalysisLog recordCopilotAnalysis(OrcaUserPrincipal actor, CopilotRequest req) {
        CopilotAnalysisLog log = new CopilotAnalysisLog();
        if (actor != null) log.setUserId(actor.getId());
        log.setPostId(req.postId());
        String mode = req.analysisMode().toUpperCase();
        if (!mode.equals("SUMMARY") && !mode.equals("EXPLAIN") && !mode.equals("SECURITY")) {
            mode = "CUSTOM";
        }
        log.setAnalysisMode(mode);
        log.setPromptQuery(req.promptQuery());
        log.setResponseText(req.responseText());
        return copilotLogRepository.save(log);
    }

    @Transactional
    public SkillPromptTemplate recordSkillPrompt(OrcaUserPrincipal actor, PromptLabRequest req) {
        SkillPromptTemplate tpl = new SkillPromptTemplate();
        if (actor != null) tpl.setCreatorId(actor.getId());
        tpl.setTargetAgent(req.targetAgent().trim());
        tpl.setTopic(req.topic().trim());
        tpl.setCompiledPrompt(req.compiledPrompt());
        return promptTemplateRepository.save(tpl);
    }

    @Transactional
    public FocusTimerSession recordFocusSession(OrcaUserPrincipal actor, FocusSessionRequest req) {
        FocusTimerSession s = new FocusTimerSession();
        s.setUserId(actor.getId());
        s.setRelatedPostId(req.relatedPostId());
        s.setDurationMinutes(req.durationMinutes() == 50 ? (short) 50 : (short) 25);
        s.setCompleted(req.completed());
        if (req.completed()) s.setCompletedAt(OffsetDateTime.now());
        return focusSessionRepository.save(s);
    }
}
