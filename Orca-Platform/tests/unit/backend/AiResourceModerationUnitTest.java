package com.orcatech.platform;

import com.orcatech.platform.dto.ResourceDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.exception.ForbiddenOperationException;
import com.orcatech.platform.exception.InvalidArchiveException;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import com.orcatech.platform.service.AiResourceService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;

import java.io.ByteArrayOutputStream;
import java.nio.charset.StandardCharsets;
import java.util.List;
import java.util.Optional;
import java.util.Set;
import java.util.UUID;
import java.util.zip.ZipEntry;
import java.util.zip.ZipOutputStream;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.when;

@ExtendWith(MockitoExtension.class)
class AiResourceModerationUnitTest {
    @Mock private AiResourceRepository resourceRepository;
    @Mock private ResourceVersionRepository versionRepository;
    @Mock private ResourceFileRepository fileRepository;
    @Mock private ModerationReviewRepository reviewRepository;
    @Mock private UserRepository userRepository;

    @org.junit.jupiter.api.io.TempDir java.nio.file.Path uploadDir;
    private AiResourceService resourceService;

    @BeforeEach
    void setUp() {
        resourceService = new AiResourceService(resourceRepository, versionRepository, fileRepository, reviewRepository, userRepository, uploadDir.toString());
    }

    private byte[] makeZip(String entryName, String content) throws Exception {
        ByteArrayOutputStream bos = new ByteArrayOutputStream();
        try (ZipOutputStream zos = new ZipOutputStream(bos)) {
            zos.putNextEntry(new ZipEntry(entryName));
            zos.write(content.getBytes(StandardCharsets.UTF_8));
            zos.closeEntry();
        }
        return bos.toByteArray();
    }

    private User memberUser() {
        User u = new User();
        u.setId(UUID.randomUUID());
        u.setUsername("minh_quan_dev");
        u.setEmail("minhquan@orcatech.vn");
        u.setPasswordHash("h");
        u.setRoles(Set.of(new Role((short) 3, "ROLE_MEMBER", "Member")));
        return u;
    }

    @Test
    void createResource_acceptsValidZipAndComputesSha256() throws Exception {
        User u = memberUser();
        when(userRepository.findById(u.getId())).thenReturn(Optional.of(u));
        when(resourceRepository.save(any(AiResource.class))).thenAnswer(i -> {
            AiResource r = i.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });
        when(versionRepository.save(any(ResourceVersion.class))).thenAnswer(i -> i.getArgument(0));

        byte[] zip = makeZip("mcp_config.json", "{\"mcpServers\":{}}");
        ResourceResponse res = resourceService.createResourceWithOptionalZip(
                new OrcaUserPrincipal(u),
                new CreateResourceRequest("MCP_SERVER", List.of("Claude", "VS Code"), "PG MCP", "Safe", "v1.0.0", "Init", "{}"),
                "pg-mcp.zip",
                zip
        );
        assertEquals("APPROVED", res.moderationStatus());
        assertNotNull(res.sha256Checksum());
        assertEquals(64, res.sha256Checksum().length());
    }

    @Test
    void createResource_rejectsNonZipMagicBytes() {
        User u = memberUser();
        when(userRepository.findById(u.getId())).thenReturn(Optional.of(u));
        byte[] fakeZip = "NOT_A_ZIP_ARCHIVE".getBytes(StandardCharsets.UTF_8);

        assertThrows(InvalidArchiveException.class, () -> resourceService.createResourceWithOptionalZip(
                new OrcaUserPrincipal(u),
                new CreateResourceRequest("PLUGIN", List.of("Codex"), "Fake", "Desc", "v1.0.0", "Init", "{}"),
                "fake.zip",
                fakeZip
        ));
    }

    @Test
    void createResource_rejectsZipSlipTraversalEntry() throws Exception {
        User u = memberUser();
        when(userRepository.findById(u.getId())).thenReturn(Optional.of(u));
        byte[] slipZip = makeZip("../../etc/passwd", "x");

        assertThrows(InvalidArchiveException.class, () -> resourceService.createResourceWithOptionalZip(
                new OrcaUserPrincipal(u),
                new CreateResourceRequest("PLUGIN", List.of("Codex"), "Slip", "Desc", "v1.0.0", "Init", "{}"),
                "slip.zip",
                slipZip
        ));
    }

    @Test
    void createResource_flagsExecutableBatInsideZipForAdminReview() throws Exception {
        User u = memberUser();
        when(userRepository.findById(u.getId())).thenReturn(Optional.of(u));
        when(resourceRepository.save(any(AiResource.class))).thenAnswer(i -> {
            AiResource r = i.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });
        when(versionRepository.save(any(ResourceVersion.class))).thenAnswer(i -> i.getArgument(0));

        byte[] flaggedZip = makeZip("scripts/install_hook.bat", "@echo off");
        ResourceResponse res = resourceService.createResourceWithOptionalZip(
                new OrcaUserPrincipal(u),
                new CreateResourceRequest("AGENT_HARNESS", List.of("Codex"), "Hook Bundle", "Desc", "v1.0.0", "Init", "{}"),
                "hook.zip",
                flaggedZip
        );
        assertEquals("FLAGGED", res.moderationStatus());
    }

    @Test
    void verifyDownloadAllowed_blocksPublicDownloadWhenResourceIsFlagged() {
        AiResource res = new AiResource();
        res.setId(UUID.randomUUID());
        res.setModerationStatus("FLAGGED");
        when(resourceRepository.findById(res.getId())).thenReturn(Optional.of(res));

        assertThrows(ForbiddenOperationException.class, () -> resourceService.verifyDownloadAllowed(res.getId()));
    }

    @Test
    void reviewResource_blocksNonAdminMemberFromApprovingResources() {
        User member = memberUser();
        assertThrows(ForbiddenOperationException.class, () -> resourceService.reviewResource(
                new OrcaUserPrincipal(member),
                UUID.randomUUID(),
                new ModerationDecisionRequest("APPROVED", "Bypass attempt")
        ));
    }

    @Test
    void writeFailureDoesNotRegisterArchive() throws Exception {
        var invalidDir = java.nio.file.Files.createFile(uploadDir.resolve("not-a-directory"));
        var service = new AiResourceService(resourceRepository, versionRepository, fileRepository,
                reviewRepository, userRepository, invalidDir.toString());
        User u = memberUser();
        when(userRepository.findById(u.getId())).thenReturn(Optional.of(u));
        when(resourceRepository.save(any(AiResource.class))).thenAnswer(i -> {
            AiResource r = i.getArgument(0);
            r.setId(UUID.randomUUID());
            return r;
        });
        when(versionRepository.save(any(ResourceVersion.class))).thenAnswer(i -> i.getArgument(0));
        var req = new CreateResourceRequest("MCP_SERVER", List.of("Claude"), "Archive", "test", "v1", "test", "{}");
        byte[] zip = makeZip("README.md", "local fixture");
        assertThrows(java.io.UncheckedIOException.class,
                () -> service.createResourceWithOptionalZip(new OrcaUserPrincipal(u), req, "test.zip", zip));
        org.mockito.Mockito.verifyNoInteractions(fileRepository, reviewRepository);
    }

    @Test
    void flaggedSnippetsCannotBeExposedThroughVersionsOrCopy() {
        AiResource res = new AiResource();
        res.setId(UUID.randomUUID());
        res.setModerationStatus("FLAGGED");
        when(resourceRepository.findById(res.getId())).thenReturn(Optional.of(res));
        assertThrows(ForbiddenOperationException.class, () -> resourceService.listResourceVersions(res.getId()));
        assertThrows(ForbiddenOperationException.class, () -> resourceService.incrementCopyCount(res.getId()));
        org.mockito.Mockito.verifyNoInteractions(versionRepository);
    }
}
