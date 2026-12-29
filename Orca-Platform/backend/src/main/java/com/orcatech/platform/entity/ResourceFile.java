package com.orcatech.platform.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "resource_files")
public class ResourceFile {
    @Id
    @GeneratedValue(strategy = GenerationType.UUID)
    private UUID id;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "resource_version_id", nullable = false)
    private ResourceVersion resourceVersion;

    @Column(name = "original_filename", nullable = false, length = 255)
    private String originalFilename;

    @Column(name = "storage_path", nullable = false)
    private String storagePath;

    @Column(name = "mime_type", nullable = false, length = 120)
    private String mimeType;

    @Column(name = "file_size_bytes", nullable = false)
    private long fileSizeBytes;

    @Column(name = "sha256_checksum", nullable = false, length = 64)
    private String sha256Checksum;

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "zip_entries_json", nullable = false, columnDefinition = "jsonb")
    private String zipEntriesJson = "[]";

    @Column(name = "magic_bytes_valid", nullable = false)
    private boolean magicBytesValid;

    @Column(name = "uploaded_at", nullable = false)
    private OffsetDateTime uploadedAt = OffsetDateTime.now();

    public UUID getId() { return id; }
    public ResourceVersion getResourceVersion() { return resourceVersion; }
    public void setResourceVersion(ResourceVersion rv) { this.resourceVersion = rv; }
    public String getOriginalFilename() { return originalFilename; }
    public void setOriginalFilename(String originalFilename) { this.originalFilename = originalFilename; }
    public String getStoragePath() { return storagePath; }
    public void setStoragePath(String storagePath) { this.storagePath = storagePath; }
    public String getMimeType() { return mimeType; }
    public void setMimeType(String mimeType) { this.mimeType = mimeType; }
    public long getFileSizeBytes() { return fileSizeBytes; }
    public void setFileSizeBytes(long fileSizeBytes) { this.fileSizeBytes = fileSizeBytes; }
    public String getSha256Checksum() { return sha256Checksum; }
    public void setSha256Checksum(String sha256Checksum) { this.sha256Checksum = sha256Checksum; }
    public String getZipEntriesJson() { return zipEntriesJson; }
    public void setZipEntriesJson(String zipEntriesJson) { this.zipEntriesJson = zipEntriesJson; }
    public boolean isMagicBytesValid() { return magicBytesValid; }
    public void setMagicBytesValid(boolean magicBytesValid) { this.magicBytesValid = magicBytesValid; }
}
