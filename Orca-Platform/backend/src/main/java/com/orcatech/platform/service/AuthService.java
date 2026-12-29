package com.orcatech.platform.service;

import com.orcatech.platform.dto.AuthDtos.*;
import com.orcatech.platform.entity.*;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.JwtTokenProvider;
import com.orcatech.platform.security.OrcaUserPrincipal;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.authentication.UsernamePasswordAuthenticationToken;
import org.springframework.security.core.Authentication;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Service;
import org.springframework.transaction.annotation.Transactional;

import java.nio.charset.StandardCharsets;
import java.security.MessageDigest;
import java.time.OffsetDateTime;
import java.util.HexFormat;
import java.util.Set;
import java.util.UUID;

@Service
public class AuthService {
    private final UserRepository userRepository;
    private final RoleRepository roleRepository;
    private final RefreshTokenRepository refreshTokenRepository;
    private final AuditLogRepository auditLogRepository;
    private final PasswordEncoder passwordEncoder;
    private final AuthenticationManager authenticationManager;
    private final JwtTokenProvider jwtTokenProvider;

    public AuthService(
            UserRepository userRepository,
            RoleRepository roleRepository,
            RefreshTokenRepository refreshTokenRepository,
            AuditLogRepository auditLogRepository,
            PasswordEncoder passwordEncoder,
            AuthenticationManager authenticationManager,
            JwtTokenProvider jwtTokenProvider
    ) {
        this.userRepository = userRepository;
        this.roleRepository = roleRepository;
        this.refreshTokenRepository = refreshTokenRepository;
        this.auditLogRepository = auditLogRepository;
        this.passwordEncoder = passwordEncoder;
        this.authenticationManager = authenticationManager;
        this.jwtTokenProvider = jwtTokenProvider;
    }

    @Transactional
    public AuthTokenResponse registerMember(RegisterRequest req) {
        if (req.password().getBytes(StandardCharsets.UTF_8).length > 72) {
            throw new IllegalArgumentException("Mật khẩu không được dài quá 72 byte.");
        }
        if (userRepository.existsByUsernameIgnoreCase(req.username())) {
            throw new IllegalArgumentException("Username đã tồn tại trên hệ thống ORCA.");
        }
        if (userRepository.existsByEmailIgnoreCase(req.email())) {
            throw new IllegalArgumentException("Email đã được đăng ký.");
        }

        Role memberRole = roleRepository.findByCode("ROLE_MEMBER")
                .orElseThrow(() -> new IllegalStateException("Chưa khởi tạo ROLE_MEMBER trong cơ sở dữ liệu."));

        User user = new User();
        user.setUsername(req.username().trim().toLowerCase());
        user.setEmail(req.email().trim().toLowerCase());
        user.setPasswordHash(passwordEncoder.encode(req.password()));
        user.setRoles(Set.of(memberRole));

        UserProfile profile = new UserProfile();
        profile.setUser(user);
        profile.setFullName(req.fullName().trim());
        String hl = req.headline() != null && !req.headline().isBlank() ? req.headline().trim() : "Community AI Builder";
        profile.setHeadline(hl);
        profile.setBadgeTitle(hl.length() <= 60 ? hl : "Registered Member");
        profile.setReputationPoints(100);
        user.setProfile(profile);

        User saved = userRepository.save(user);
        auditLogRepository.save(new AuditLog(saved.getId(), "MEMBER_REGISTERED", "USER", saved.getId().toString(), "{}"));

        OrcaUserPrincipal principal = new OrcaUserPrincipal(saved);
        return issueTokenPair(saved, principal);
    }

    @Transactional
    public AuthTokenResponse login(LoginRequest req) {
        Authentication auth = authenticationManager.authenticate(
                new UsernamePasswordAuthenticationToken(req.identifier(), req.password())
        );
        OrcaUserPrincipal principal = (OrcaUserPrincipal) auth.getPrincipal();
        User user = userRepository.findById(principal.getId()).orElseThrow();
        auditLogRepository.save(new AuditLog(user.getId(), "USER_LOGIN", "USER", user.getId().toString(), "{}"));
        return issueTokenPair(user, principal);
    }

    @Transactional
    public AuthTokenResponse updateProfile(OrcaUserPrincipal actor, UpdateProfileRequest req) {
        User user = userRepository.findById(actor.getId()).orElseThrow();

        if (req.username() != null && !req.username().isBlank()) {
            String cleanUser = req.username().trim().replaceFirst("^@+", "").toLowerCase();
            if (!cleanUser.matches("^[a-z0-9_.]{3,40}$")) {
                throw new IllegalArgumentException("Username chỉ gồm chữ thường, số, dấu gạch dưới hoặc dấu chấm (3–40 ký tự).");
            }
            if (!cleanUser.equalsIgnoreCase(user.getUsername()) && userRepository.existsByUsernameIgnoreCase(cleanUser)) {
                throw new IllegalArgumentException("ID / @username này đã được thành viên khác sử dụng.");
            }
            user.setUsername(cleanUser);
        }

        UserProfile p = user.getProfile();
        if (p == null) {
            p = new UserProfile();
            p.setUser(user);
            p.setFullName(user.getUsername());
            user.setProfile(p);
        }

        if (req.fullName() != null && !req.fullName().isBlank()) {
            p.setFullName(req.fullName().trim());
        }
        if (req.headline() != null && !req.headline().isBlank()) {
            p.setHeadline(req.headline().trim().substring(0, Math.min(180, req.headline().trim().length())));
        }
        if (req.badgeTitle() != null && !req.badgeTitle().isBlank()) {
            p.setBadgeTitle(req.badgeTitle().trim().substring(0, Math.min(60, req.badgeTitle().trim().length())));
            if (req.headline() == null || req.headline().isBlank()) {
                p.setHeadline(p.getBadgeTitle());
            }
        }
        if (req.statusText() != null) {
            p.setStatusText(req.statusText().trim());
        }
        if (req.bio() != null) {
            p.setBio(req.bio().trim());
        }
        if (req.organization() != null) {
            p.setOrganization(req.organization().trim());
        }
        if (req.location() != null) {
            p.setLocation(req.location().trim());
        }
        if (req.skillsText() != null) {
            p.setSkillsText(req.skillsText().trim());
        }
        if (req.githubUrl() != null) {
            p.setGithubUrl(req.githubUrl().trim());
        }
        if (req.websiteUrl() != null) {
            p.setWebsiteUrl(req.websiteUrl().trim());
        }
        if (req.avatarUrl() != null) {
            p.setAvatarUrl(DisplayInput.link(req.avatarUrl(), true));
        }
        if (req.coverBannerUrl() != null) {
            p.setCoverBannerUrl(DisplayInput.link(req.coverBannerUrl(), true));
        }
        if (req.coverGradient() != null && !req.coverGradient().isBlank()) {
            p.setCoverGradient(DisplayInput.gradient(req.coverGradient()));
        }

        User saved = userRepository.save(user);
        auditLogRepository.save(new AuditLog(saved.getId(), "PROFILE_UPDATED", "USER", saved.getId().toString(), "{}"));
        return issueTokenPair(saved, new OrcaUserPrincipal(saved));
    }

    public UserSummaryDto toUserSummary(User user) {
        UserProfile p = user.getProfile();
        return new UserSummaryDto(
                user.getId(),
                user.getUsername(),
                user.getEmail(),
                p != null ? p.getFullName() : user.getUsername(),
                p != null ? p.getHeadline() : "AI & Software Builder",
                p != null ? p.getBadgeTitle() : "Member",
                p != null ? p.getStatusText() : null,
                p != null ? p.getBio() : null,
                p != null ? p.getOrganization() : null,
                p != null ? p.getLocation() : null,
                p != null ? p.getSkillsText() : null,
                p != null ? p.getGithubUrl() : null,
                p != null ? p.getWebsiteUrl() : null,
                p != null ? p.getAvatarUrl() : null,
                p != null ? p.getCoverBannerUrl() : null,
                p != null && p.getCoverGradient() != null ? p.getCoverGradient() : "from-cyan-500 via-sky-600 to-indigo-700",
                p != null ? p.getReputationPoints() : 0,
                user.getRoles().stream().map(Role::getCode).sorted().toList()
        );
    }

    private AuthTokenResponse issueTokenPair(User user, OrcaUserPrincipal principal) {
        String accessToken = jwtTokenProvider.generateAccessToken(principal);
        String rawRefresh = UUID.randomUUID() + "-" + UUID.randomUUID();
        RefreshToken rt = new RefreshToken();
        rt.setUser(user);
        rt.setTokenHash(sha256Hex(rawRefresh));
        rt.setExpiresAt(OffsetDateTime.now().plusDays(7));
        refreshTokenRepository.save(rt);

        return new AuthTokenResponse(accessToken, rawRefresh, "Bearer", toUserSummary(user));
    }

    private String sha256Hex(String input) {
        try {
            MessageDigest md = MessageDigest.getInstance("SHA-256");
            return HexFormat.of().formatHex(md.digest(input.getBytes(StandardCharsets.UTF_8)));
        } catch (Exception e) {
            throw new IllegalStateException(e);
        }
    }
}
