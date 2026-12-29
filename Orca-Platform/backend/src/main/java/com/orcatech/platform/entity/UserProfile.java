package com.orcatech.platform.entity;

import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "user_profiles")
public class UserProfile {
    @Id
    @Column(name = "user_id")
    private UUID userId;

    @OneToOne
    @MapsId
    @JoinColumn(name = "user_id")
    private User user;

    @Column(name = "full_name", nullable = false, length = 100)
    private String fullName;

    @Column(name = "avatar_url", columnDefinition = "TEXT")
    private String avatarUrl;

    @Column(name = "cover_banner_url", columnDefinition = "TEXT")
    private String coverBannerUrl;

    @Column(name = "cover_gradient", nullable = false, length = 120)
    private String coverGradient = "from-cyan-500 via-sky-600 to-indigo-700";

    @Column(nullable = false, length = 180)
    private String headline = "AI & Software Builder";

    @Column(name = "badge_title", nullable = false, length = 60)
    private String badgeTitle = "Member";

    @Column(name = "status_text", length = 160)
    private String statusText;

    @Column(length = 160)
    private String organization;

    @Column(length = 120)
    private String location;

    @Column(name = "skills_text", length = 320)
    private String skillsText;

    @Column(name = "github_url", length = 255)
    private String githubUrl;

    @Column(name = "website_url", length = 255)
    private String websiteUrl;

    @Column(name = "reputation_points", nullable = false)
    private int reputationPoints = 0;

    @Column(name = "preferred_locale", nullable = false, length = 8)
    private String preferredLocale = "vi";

    @Column(nullable = false, length = 64)
    private String timezone = "Asia/Ho_Chi_Minh";

    @Column(columnDefinition = "TEXT")
    private String bio;

    public UUID getUserId() { return userId; }
    public void setUser(User user) { this.user = user; }
    public String getFullName() { return fullName; }
    public void setFullName(String fullName) { this.fullName = fullName; }
    public String getAvatarUrl() { return avatarUrl; }
    public void setAvatarUrl(String avatarUrl) { this.avatarUrl = avatarUrl; }
    public String getCoverBannerUrl() { return coverBannerUrl; }
    public void setCoverBannerUrl(String coverBannerUrl) { this.coverBannerUrl = coverBannerUrl; }
    public String getCoverGradient() { return coverGradient; }
    public void setCoverGradient(String coverGradient) { this.coverGradient = coverGradient; }
    public String getHeadline() { return headline; }
    public void setHeadline(String headline) { this.headline = headline; }
    public String getBadgeTitle() { return badgeTitle; }
    public void setBadgeTitle(String badgeTitle) { this.badgeTitle = badgeTitle; }
    public String getStatusText() { return statusText; }
    public void setStatusText(String statusText) { this.statusText = statusText; }
    public String getOrganization() { return organization; }
    public void setOrganization(String organization) { this.organization = organization; }
    public String getLocation() { return location; }
    public void setLocation(String location) { this.location = location; }
    public String getSkillsText() { return skillsText; }
    public void setSkillsText(String skillsText) { this.skillsText = skillsText; }
    public String getGithubUrl() { return githubUrl; }
    public void setGithubUrl(String githubUrl) { this.githubUrl = githubUrl; }
    public String getWebsiteUrl() { return websiteUrl; }
    public void setWebsiteUrl(String websiteUrl) { this.websiteUrl = websiteUrl; }
    public int getReputationPoints() { return reputationPoints; }
    public void setReputationPoints(int reputationPoints) { this.reputationPoints = reputationPoints; }
    public String getPreferredLocale() { return preferredLocale; }
    public void setPreferredLocale(String preferredLocale) { this.preferredLocale = preferredLocale; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public String getBio() { return bio; }
    public void setBio(String bio) { this.bio = bio; }
}
