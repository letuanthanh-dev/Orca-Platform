package com.orcatech.platform.service;

import com.orcatech.platform.dto.MediaDtos.MediaUploadResponse;
import com.orcatech.platform.entity.MediaAsset;
import com.orcatech.platform.exception.ResourceNotFoundException;
import com.orcatech.platform.repository.MediaAssetRepository;
import com.orcatech.platform.security.OrcaUserPrincipal;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.security.MessageDigest;
import java.util.HexFormat;
import java.util.UUID;

@Service
public class MediaService {
    private static final long MAX_MEDIA_BYTES = 100L * 1024L * 1024L; // 100 MB for images & inline videos

    private final MediaAssetRepository mediaAssetRepository;

    public MediaService(MediaAssetRepository mediaAssetRepository) {
        this.mediaAssetRepository = mediaAssetRepository;
    }

    @Transactional
    public MediaUploadResponse storeUploadedImage(OrcaUserPrincipal actor, String originalFilename, byte[] bytes) {
        if (bytes == null || bytes.length == 0) {
            throw new IllegalArgumentException("Tệp phương tiện tải lên không được rỗng.");
        }
        if (bytes.length > MAX_MEDIA_BYTES) {
            throw new IllegalArgumentException("Kích thước tệp phương tiện vượt quá giới hạn 100 MB.");
        }
        if (originalFilename != null && (originalFilename.length() > 240
                || originalFilename.matches("(?s).*[\\p{Cntrl}/\\\\].*"))) {
            throw new IllegalArgumentException("Tên tệp phương tiện không hợp lệ.");
        }
        String detectedMime = detectMediaMimeByMagicBytes(bytes, originalFilename);
        if (detectedMime == null) {
            throw new IllegalArgumentException("Định dạng không hợp lệ (chỉ chấp nhận JPEG, PNG, WEBP, GIF, MP4, WEBM, OGG).");
        }

        String checksum = sha256(bytes);
        var existing = mediaAssetRepository.findFirstByUploaderIdAndSha256Checksum(actor.getId(), checksum);
        if (existing.isPresent()) return response(existing.get());
        MediaAsset asset = new MediaAsset();
        asset.setUploaderId(actor.getId());
        asset.setOriginalFilename(originalFilename != null && !originalFilename.isBlank() ? originalFilename : "orca-media.bin");
        asset.setMimeType(detectedMime);
        asset.setFileSizeBytes(bytes.length);
        asset.setSha256Checksum(checksum);
        asset.setBinaryData(bytes);

        return response(mediaAssetRepository.save(asset));
    }

    private MediaUploadResponse response(MediaAsset saved) {
        return new MediaUploadResponse(
                saved.getId(),
                "/api/v1/media/" + saved.getId(),
                saved.getOriginalFilename(),
                saved.getMimeType(),
                saved.getFileSizeBytes(),
                saved.getSha256Checksum(),
                saved.getCreatedAt()
        );
    }

    @Transactional(readOnly = true)
    public MediaAsset getImageById(UUID id) {
        return mediaAssetRepository.findById(id)
                .orElseThrow(() -> new ResourceNotFoundException("Không tìm thấy phương tiện trong cơ sở dữ liệu: " + id));
    }

    private String detectMediaMimeByMagicBytes(byte[] b, String filename) {
        if (b.length >= 3 && (b[0] & 0xFF) == 0xFF && (b[1] & 0xFF) == 0xD8 && (b[2] & 0xFF) == 0xFF) {
            return "image/jpeg";
        }
        if (b.length >= 8 && (b[0] & 0xFF) == 0x89 && b[1] == 0x50 && b[2] == 0x4E && b[3] == 0x47) {
            return "image/png";
        }
        if (b.length >= 6 && b[0] == 'G' && b[1] == 'I' && b[2] == 'F' && b[3] == '8') {
            return "image/gif";
        }
        if (b.length >= 12 && b[0] == 'R' && b[1] == 'I' && b[2] == 'F' && b[3] == 'F'
                && b[8] == 'W' && b[9] == 'E' && b[10] == 'B' && b[11] == 'P') {
            return "image/webp";
        }
        // MP4 ISO Base Media File Format ('ftyp' at offset 4)
        if (b.length >= 12 && b[4] == 'f' && b[5] == 't' && b[6] == 'y' && b[7] == 'p') {
            return "video/mp4";
        }
        // WebM / Matroska EBML magic bytes 0x1A 0x45 0xDF 0xA3
        if (b.length >= 4 && (b[0] & 0xFF) == 0x1A && (b[1] & 0xFF) == 0x45 && (b[2] & 0xFF) == 0xDF && (b[3] & 0xFF) == 0xA3) {
            return "video/webm";
        }
        // Ogg stream 'OggS'
        if (b.length >= 4 && b[0] == 'O' && b[1] == 'g' && b[2] == 'g' && b[3] == 'S') {
            return "video/ogg";
        }
        return null;
    }

    private String sha256(byte[] bytes) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(bytes));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
