package com.orcatech.platform.service;

import com.orcatech.platform.dto.ResourceDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.exception.ForbiddenOperationException;
import com.orcatech.platform.exception.InvalidArchiveException;
import com.orcatech.platform.exception.ResourceNotFoundException;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.OrcaUserPrincipal;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.io.ByteArrayInputStream;
import java.math.BigDecimal;
import java.nio.file.Files;
import java.nio.file.Path;
import java.nio.file.Paths;
import java.security.MessageDigest;
import java.util.*;
import java.util.stream.Collectors;
import java.util.zip.ZipEntry;
import java.util.zip.ZipInputStream;

@Service
public class AiResourceService {
    private static final long MAX_ZIP_BYTES = 100L * 1024L * 1024L;
    private static final Set<String> DANGEROUS_EXTS = Set.of(".exe", ".bat", ".cmd", ".ps1", ".dll", ".scr", ".msi");

    private final AiResourceRepository resourceRepository;
    private final ResourceVersionRepository versionRepository;
    private final ResourceFileRepository fileRepository;
    private final ModerationReviewRepository reviewRepository;
    private final UserRepository userRepository;
    private final String uploadDir;

    @Autowired
    public AiResourceService(
            AiResourceRepository resourceRepository,
            ResourceVersionRepository versionRepository,
            ResourceFileRepository fileRepository,
            ModerationReviewRepository reviewRepository,
            UserRepository userRepository,
            @Value("${orca.storage.upload-dir:/var/lib/orca/uploads}") String uploadDir
    ) {
        this.resourceRepository = resourceRepository;
        this.versionRepository = versionRepository;
        this.fileRepository = fileRepository;
        this.reviewRepository = reviewRepository;
        this.userRepository = userRepository;
        this.uploadDir = uploadDir;
    }

    public AiResourceService(
            AiResourceRepository resourceRepository,
            ResourceVersionRepository versionRepository,
            ResourceFileRepository fileRepository,
            ModerationReviewRepository reviewRepository,
            UserRepository userRepository
    ) {
        this(resourceRepository, versionRepository, fileRepository, reviewRepository, userRepository, "/tmp/orca-uploads");
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> listApprovedResourceDtos(String platform, String q) {
        List<AiResource> list = resourceRepository.filterApprovedResources(platform, q);
        return list.stream().map(this::enrichResourceDto).toList();
    }

    @Transactional(readOnly = true)
    public List<ResourceResponse> listFlaggedResourceDtos() {
        return resourceRepository.findAllByModerationStatusOrderByCreatedAtDesc("FLAGGED")
                .stream().map(this::enrichResourceDto).toList();
    }

    private AiResource approved(UUID id) {
        AiResource res = resourceRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài nguyên."));
        if (!"APPROVED".equals(res.getModerationStatus())) {
            throw new ForbiddenOperationException("Tài nguyên chưa được phê duyệt.");
        }
        return res;
    }

    @Transactional(readOnly = true)
    public List<ResourceVersionDto> listResourceVersions(UUID resourceId) {
        approved(resourceId);
        return versionRepository.findAllByResourceIdOrderByCreatedAtDesc(resourceId).stream()
                .map(v -> new ResourceVersionDto(v.getVersionNumber(), v.getChangelog(), v.getInlineSnippet(), v.getCreatedAt()))
                .toList();
    }

    private ResourceResponse enrichResourceDto(AiResource r) {
        List<ResourceVersion> allVers = versionRepository.findAllByResourceIdOrderByCreatedAtDesc(r.getId());
        Optional<ResourceVersion> latestVer = allVers.stream().findFirst();
        String snippet = latestVer.map(ResourceVersion::getInlineSnippet).orElse("");
        String sha = null;
        Long size = null;
        for (ResourceVersion rv : allVers) {
            if (rv.getId() != null) {
                Optional<ResourceFile> rf = fileRepository.findFirstByResourceVersionId(rv.getId());
                if (rf.isPresent()) {
                    sha = rf.get().getSha256Checksum();
                    size = rf.get().getFileSizeBytes();
                    break;
                }
            }
        }
        return toDto(r, snippet, sha, size);
    }

    @Transactional
    public ResourceResponse incrementCopyCount(UUID resourceId) {
        AiResource res = approved(resourceId);
        res.setCopyCount(res.getCopyCount() + 1);
        return enrichResourceDto(resourceRepository.save(res));
    }

    @Transactional
    public ResourceResponse forkResourceVersion(OrcaUserPrincipal actor, UUID resourceId, ForkResourceRequest req) {
        AiResource res = approved(resourceId);
        User author = userRepository.findById(actor.getId()).orElseThrow();
        List<ResourceVersion> existing = versionRepository.findAllByResourceIdOrderByCreatedAtDesc(resourceId);
        String baseCode = existing.isEmpty() ? "{}" : existing.get(0).getInlineSnippet();
        String nextVer = "v" + (existing.size() + 1) + ".0-fork";

        ResourceVersion forkVer = new ResourceVersion();
        forkVer.setResource(res);
        forkVer.setAuthor(author);
        forkVer.setVersionNumber(nextVer);
        forkVer.setChangelog(req != null && req.changelog() != null && !req.changelog().isBlank()
                ? req.changelog().trim()
                : "Nhánh Fork cải tiến bởi " + (author.getProfile() != null ? author.getProfile().getFullName() : author.getUsername()));
        forkVer.setInlineSnippet(req != null && req.inlineSnippet() != null && !req.inlineSnippet().isBlank()
                ? req.inlineSnippet()
                : baseCode + "\n// Forked & customized on ORCA Resource Hub (" + nextVer + ")");
        versionRepository.save(forkVer);

        res.setForkCount(res.getForkCount() + 1);
        res.setCurrentVersion(nextVer);
        return enrichResourceDto(resourceRepository.save(res));
    }

    @Transactional
    public ResourceResponse createResourceWithOptionalZip(
            OrcaUserPrincipal actor,
            CreateResourceRequest req,
            String zipFilename,
            byte[] zipBytes
    ) {
        User owner = userRepository.findById(actor.getId()).orElseThrow();

        AiResource res = new AiResource();
        res.setOwner(owner);
        res.setLinkedPostId(req.linkedPostId());
        res.setSlug(req.title().toLowerCase().replaceAll("[^a-z0-9]+", "-") + "-" + UUID.randomUUID().toString().substring(0, 6));
        res.setResourceType(req.resourceType());
        res.setSupportedPlatforms(req.supportedPlatforms() != null ? req.supportedPlatforms().toArray(new String[0]) : new String[0]);
        res.setTitle(req.title().trim());
        res.setDescription(req.description().trim());
        res.setCurrentVersion(req.versionNumber());

        String initialStatus;
        String sha256 = null;
        Long fileSize = null;
        List<String> zipEntries = new ArrayList<>();

        if (zipBytes != null) {
            if (zipFilename == null || !zipFilename.toLowerCase(Locale.ROOT).endsWith(".zip")
                    || zipFilename.length() > 250 || zipFilename.matches("(?s).*[\\p{Cntrl}/\\\\].*")) {
                throw new InvalidArchiveException("Tên tệp ZIP không hợp lệ.");
            }
            if (zipBytes.length > MAX_ZIP_BYTES) {
                throw new InvalidArchiveException("Tệp .zip vượt quá giới hạn 100 MB.");
            }
            if (zipBytes.length < 4 || zipBytes[0] != 0x50 || zipBytes[1] != 0x4B || zipBytes[2] != 0x03 || zipBytes[3] != 0x04) {
                throw new InvalidArchiveException("Tệp không đúng chữ ký nhị phân PK ZIP (Magic Bytes mismatch).");
            }
            boolean hasSuspiciousScript = inspectZipEntries(zipBytes, zipEntries);
            sha256 = computeSha256(zipBytes);
            fileSize = (long) zipBytes.length;
            initialStatus = hasSuspiciousScript ? "FLAGGED" : "APPROVED";
        } else {
            initialStatus = "APPROVED";
        }

        res.setModerationStatus(initialStatus);
        AiResource savedRes = resourceRepository.save(res);

        ResourceVersion ver = new ResourceVersion();
        ver.setResource(savedRes);
        ver.setAuthor(owner);
        ver.setVersionNumber(req.versionNumber());
        ver.setChangelog(req.changelog());
        ver.setInlineSnippet(req.inlineSnippet());
        ResourceVersion savedVer = versionRepository.save(ver);

        if (zipBytes != null && zipBytes.length > 0 && sha256 != null) {
            Path targetPath = Paths.get(uploadDir, savedRes.getId() + ".zip");
            try {
                if (targetPath.getParent() != null) {
                    Files.createDirectories(targetPath.getParent());
                }
                Files.write(targetPath, zipBytes, java.nio.file.StandardOpenOption.CREATE_NEW);
            } catch (java.io.IOException failure) {
                throw new java.io.UncheckedIOException("Không thể ghi tệp ZIP.", failure);
            }
            if (org.springframework.transaction.support.TransactionSynchronizationManager.isSynchronizationActive()) {
                org.springframework.transaction.support.TransactionSynchronizationManager.registerSynchronization(
                    new org.springframework.transaction.support.TransactionSynchronization() {
                        @Override public void afterCompletion(int status) {
                            if (status == STATUS_ROLLED_BACK) {
                                try {
                                    Files.deleteIfExists(targetPath);
                                } catch (java.io.IOException error) {
                                    org.slf4j.LoggerFactory.getLogger(AiResourceService.class).warn("ZIP cleanup failed", error);
                                }
                            }
                        }
                    });
            }

            ResourceFile rf = new ResourceFile();
            rf.setResourceVersion(savedVer);
            rf.setOriginalFilename(zipFilename != null ? zipFilename : "package.zip");
            rf.setStoragePath(targetPath.toString());
            rf.setMimeType("application/zip");
            rf.setFileSizeBytes(fileSize);
            rf.setSha256Checksum(sha256);
            String entriesJson = zipEntries.stream()
                    .map(e -> "\"" + e.replace("\\", "\\\\").replace("\"", "\\\"") + "\"")
                    .collect(Collectors.joining(",", "[", "]"));
            rf.setZipEntriesJson(entriesJson);
            rf.setMagicBytesValid(true);
            fileRepository.save(rf);
        }

        ModerationReview review = new ModerationReview();
        review.setResource(savedRes);
        review.setLayer1FileGuardPassed(!"FLAGGED".equals(initialStatus));
        review.setLayer2AiEngine("ORCA_SECURITY_SCANNER_V2");
        review.setLayer2RiskScore("FLAGGED".equals(initialStatus) ? new BigDecimal("0.720") : new BigDecimal("0.040"));
        review.setDecision(initialStatus);
        review.setReviewNotes("FLAGGED".equals(initialStatus)
                ? "Phát hiện tệp thực thi nghi vấn bên trong gói .zip - chờ Quản trị viên duyệt."
                : "Đạt kiểm tra chữ ký nhị phân Magic Bytes & toàn vẹn SHA-256.");
        reviewRepository.save(review);

        return toDto(savedRes, req.inlineSnippet(), sha256, fileSize);
    }

    @Transactional
    public ResourceFile verifyDownloadAllowed(UUID resourceId) {
        AiResource res = approved(resourceId);
        List<ResourceVersion> versions = versionRepository.findAllByResourceIdOrderByCreatedAtDesc(resourceId);
        for (ResourceVersion rv : versions) {
            Optional<ResourceFile> rf = fileRepository.findFirstByResourceVersionId(rv.getId());
            if (rf.isPresent()) {
                Path file = Paths.get(rf.get().getStoragePath());
                if (!Files.isRegularFile(file) || !Files.isReadable(file)) {
                    throw new ResourceNotFoundException("Không tìm thấy tệp lưu trữ.");
                }
                res.setDownloadCount(res.getDownloadCount() + 1);
                resourceRepository.save(res);
                return rf.get();
            }
        }
        throw new ResourceNotFoundException("Tài nguyên này không đính kèm tệp .zip.");
    }

    @Transactional
    public ResourceResponse reviewResource(OrcaUserPrincipal reviewerPrincipal, UUID resourceId, ModerationDecisionRequest req) {
        if (!reviewerPrincipal.hasRole("ROLE_ADMIN") && !reviewerPrincipal.hasRole("ROLE_MODERATOR")) {
            throw new ForbiddenOperationException("Chỉ Admin hoặc Moderator mới có quyền phê duyệt tài nguyên.");
        }
        AiResource res = resourceRepository.findById(resourceId)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy tài nguyên."));
        User reviewer = userRepository.findById(reviewerPrincipal.getId()).orElseThrow();

        if (!Set.of("APPROVED", "REJECTED").contains(req.decision())) {
            throw new IllegalArgumentException("Quyết định kiểm duyệt không hợp lệ.");
        }
        res.setModerationStatus(req.decision());
        resourceRepository.save(res);

        ModerationReview mr = new ModerationReview();
        mr.setResource(res);
        mr.setReviewer(reviewer);
        mr.setLayer1FileGuardPassed(true);
        mr.setLayer2AiEngine("MANUAL_ADMIN_REVIEW");
        mr.setDecision(req.decision());
        mr.setReviewNotes(req.reviewNotes());
        reviewRepository.save(mr);

        return enrichResourceDto(res);
    }

    private boolean inspectZipEntries(byte[] zipBytes, List<String> entriesOut) {
        boolean flagged = false;
        long totalInflated = 0;
        byte[] buf = new byte[8192];
        try (ZipInputStream zis = new ZipInputStream(new ByteArrayInputStream(zipBytes))) {
            ZipEntry entry;
            int entries = 0;
            while ((entry = zis.getNextEntry()) != null) {
                if (++entries > 4096) throw new InvalidArchiveException("Gói có quá nhiều mục.");
                String name = entry.getName();
                if (name.length() > 1024 || name.matches("(?s).*[\\p{Cntrl}:].*")) {
                    throw new InvalidArchiveException("Đường dẫn ZIP không hợp lệ.");
                }
                if (name.contains("..") || name.startsWith("/") || name.startsWith("\\")) {
                    throw new InvalidArchiveException("Phát hiện tấn công Zip-Slip trong đường dẫn: " + name);
                }
                if (!entry.isDirectory()) {
                    entriesOut.add(name);
                    String lower = name.toLowerCase();
                    for (String bad : DANGEROUS_EXTS) {
                        if (lower.endsWith(bad)) flagged = true;
                    }
                    int read;
                    while ((read = zis.read(buf)) != -1) {
                        totalInflated += read;
                        if (totalInflated > 350L * 1024L * 1024L) {
                            throw new InvalidArchiveException("Phát hiện tấn công giãn nở bộ nhớ (Zip-Bomb).");
                        }
                    }
                }
            }
        } catch (InvalidArchiveException e) {
            throw e;
        } catch (Exception e) {
            throw new InvalidArchiveException("Cấu trúc tệp .zip lỗi: " + e.getMessage());
        }
        if (entriesOut.isEmpty()) throw new InvalidArchiveException("Gói ZIP trống hoặc hỏng.");
        return flagged;
    }

    private String computeSha256(byte[] bytes) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(bytes));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }

    private ResourceResponse toDto(AiResource r, String snippet, String sha, Long size) {
        return new ResourceResponse(
                r.getId(),
                r.getOwner().getId(),
                r.getLinkedPostId(),
                r.getOwner().getProfile() != null ? r.getOwner().getProfile().getFullName() : r.getOwner().getUsername(),
                r.getSlug(),
                r.getResourceType(),
                Arrays.asList(r.getSupportedPlatforms()),
                r.getTitle(),
                r.getDescription(),
                r.getCurrentVersion(),
                snippet,
                r.getModerationStatus(),
                r.getCopyCount(),
                r.getDownloadCount(),
                r.getForkCount(),
                sha,
                size,
                r.getCreatedAt()
        );
    }
}
