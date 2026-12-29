package com.orcatech.platform.controller;

import com.orcatech.platform.dto.ResourceDtos.*;
import com.orcatech.platform.entity.ResourceFile;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.AiResourceService;
import jakarta.validation.Valid;
import org.springframework.http.HttpHeaders;
import org.springframework.http.HttpStatus;
import org.springframework.http.MediaType;
import org.springframework.http.ResponseEntity;
import org.springframework.security.access.prepost.PreAuthorize;
import org.springframework.security.core.annotation.AuthenticationPrincipal;
import org.springframework.web.bind.annotation.*;
import org.springframework.web.multipart.MultipartFile;

import java.io.IOException;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.util.List;
import java.util.Map;
import java.util.UUID;

@RestController
@RequestMapping("/api/v1")
public class AiResourceController {
    private final AiResourceService resourceService;

    public AiResourceController(AiResourceService resourceService) {
        this.resourceService = resourceService;
    }

    @GetMapping("/resources")
    public List<ResourceResponse> listApprovedResources(
            @RequestParam(required = false) String platform,
            @RequestParam(required = false) String q
    ) {
        return resourceService.listApprovedResourceDtos(platform, q);
    }

    @GetMapping("/resources/{id}/versions")
    public List<ResourceVersionDto> listResourceVersions(@PathVariable UUID id) {
        return resourceService.listResourceVersions(id);
    }

    @PostMapping("/resources/{id}/copy")
    public ResourceResponse recordCopy(@PathVariable UUID id) {
        return resourceService.incrementCopyCount(id);
    }

    @PostMapping("/resources/{id}/fork")
    public ResourceResponse forkResource(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID id,
            @RequestBody(required = false) ForkResourceRequest request
    ) {
        return resourceService.forkResourceVersion(principal, id, request);
    }

    @PostMapping(value = "/resources", consumes = MediaType.MULTIPART_FORM_DATA_VALUE)
    public ResponseEntity<ResourceResponse> publishResource(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @Valid @RequestPart("metadata") CreateResourceRequest metadata,
            @RequestPart(value = "zipArchive", required = false) MultipartFile zipArchive
    ) throws IOException {
        byte[] bytes = zipArchive != null ? zipArchive.getBytes() : null;
        String name = zipArchive != null ? zipArchive.getOriginalFilename() : null;
        return ResponseEntity.status(HttpStatus.CREATED)
                .body(resourceService.createResourceWithOptionalZip(principal, metadata, name, bytes));
    }

    @GetMapping("/resources/{id}/download-meta")
    public Map<String, Object> verifyAndGetDownloadMeta(@PathVariable UUID id) {
        ResourceFile rf = resourceService.verifyDownloadAllowed(id);
        return Map.of(
                "filename", rf.getOriginalFilename(),
                "sizeBytes", rf.getFileSizeBytes(),
                "sha256", rf.getSha256Checksum(),
                "entries", rf.getZipEntriesJson()
        );
    }

    @GetMapping("/resources/{id}/download")
    public ResponseEntity<byte[]> downloadApprovedZip(@PathVariable UUID id) throws IOException {
        ResourceFile rf = resourceService.verifyDownloadAllowed(id);
        Path p = Paths.get(rf.getStoragePath());
        byte[] data = Files.readAllBytes(p);
        return ResponseEntity.ok()
                .contentType(MediaType.parseMediaType("application/zip"))
                .header(HttpHeaders.CONTENT_DISPOSITION, "attachment; filename=\"" + rf.getOriginalFilename().replace("\"", "") + "\"")
                .body(data);
    }

    @GetMapping("/admin/moderation/pending")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MODERATOR')")
    public List<ResourceResponse> listFlaggedResources() {
        return resourceService.listFlaggedResourceDtos();
    }

    @PostMapping("/admin/moderation/{resourceId}/review")
    @PreAuthorize("hasAnyAuthority('ROLE_ADMIN','ROLE_MODERATOR')")
    public ResourceResponse reviewResource(
            @AuthenticationPrincipal OrcaUserPrincipal principal,
            @PathVariable UUID resourceId,
            @Valid @RequestBody ModerationDecisionRequest request
    ) {
        return resourceService.reviewResource(principal, resourceId, request);
    }
}
