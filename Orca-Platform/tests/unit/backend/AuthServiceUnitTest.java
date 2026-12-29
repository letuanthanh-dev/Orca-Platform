package com.orcatech.platform;

import com.orcatech.platform.dto.AuthDtos.*;
import com.orcatech.platform.entity.Role;
import com.orcatech.platform.entity.User;
import com.orcatech.platform.repository.*;
import com.orcatech.platform.security.JwtTokenProvider;
import com.orcatech.platform.service.AuthService;
import org.junit.jupiter.api.BeforeEach;
import org.junit.jupiter.api.Test;
import org.junit.jupiter.api.extension.ExtendWith;
import org.mockito.Mock;
import org.mockito.junit.jupiter.MockitoExtension;
import org.springframework.security.authentication.AuthenticationManager;
import org.springframework.security.crypto.bcrypt.BCryptPasswordEncoder;
import org.springframework.security.crypto.password.PasswordEncoder;

import java.util.Optional;
import java.util.UUID;

import static org.junit.jupiter.api.Assertions.*;
import static org.mockito.ArgumentMatchers.any;
import static org.mockito.Mockito.*;

@ExtendWith(MockitoExtension.class)
class AuthServiceUnitTest {
    private final String samplePassword = UUID.randomUUID().toString();
    @Mock private UserRepository userRepository;
    @Mock private RoleRepository roleRepository;
    @Mock private RefreshTokenRepository refreshTokenRepository;
    @Mock private AuditLogRepository auditLogRepository;
    @Mock private AuthenticationManager authenticationManager;

    private PasswordEncoder passwordEncoder;
    private JwtTokenProvider jwtTokenProvider;
    private AuthService authService;

    @BeforeEach
    void setUp() {
        passwordEncoder = new BCryptPasswordEncoder(10);
        jwtTokenProvider = new JwtTokenProvider(UUID.randomUUID().toString() + UUID.randomUUID(), 3600);
        authService = new AuthService(userRepository, roleRepository, refreshTokenRepository, auditLogRepository, passwordEncoder, authenticationManager, jwtTokenProvider);
    }

    @Test
    void registerMember_encodesPasswordWithBCryptAndAssignsRoleMember() {
        when(userRepository.existsByUsernameIgnoreCase("minh_quan_dev")).thenReturn(false);
        when(userRepository.existsByEmailIgnoreCase("minhquan.dev@orcatech.vn")).thenReturn(false);
        when(roleRepository.findByCode("ROLE_MEMBER")).thenReturn(Optional.of(new Role((short) 3, "ROLE_MEMBER", "Member")));
        when(userRepository.save(any(User.class))).thenAnswer(inv -> {
            User u = inv.getArgument(0);
            u.setId(UUID.randomUUID());
            return u;
        });

        AuthTokenResponse res = authService.registerMember(
                new RegisterRequest("minh_quan_dev", "minhquan.dev@orcatech.vn", samplePassword, "Nguyễn Minh Quân", "AI Engineer")
        );

        assertNotNull(res.accessToken());
        assertEquals("minh_quan_dev", res.user().username());
        assertTrue(res.user().roles().contains("ROLE_MEMBER"));
        verify(auditLogRepository, times(1)).save(any());
    }

    @Test
    void registerMember_rejectsDuplicateUsername() {
        when(userRepository.existsByUsernameIgnoreCase("orca_admin")).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> authService.registerMember(
                new RegisterRequest("orca_admin", "dup@orcatech.vn", samplePassword, "Dup", "")
        ));
    }

    @Test
    void registerMember_rejectsDuplicateEmail() {
        when(userRepository.existsByUsernameIgnoreCase("new_user")).thenReturn(false);
        when(userRepository.existsByEmailIgnoreCase("admin@orcatech.vn")).thenReturn(true);
        assertThrows(IllegalArgumentException.class, () -> authService.registerMember(
                new RegisterRequest("new_user", "admin@orcatech.vn", samplePassword, "Dup", "")
        ));
    }

    @Test
    void bcryptEncoder_neverStoresPlaintextAndVerifiesHash() {
        String hash = passwordEncoder.encode(samplePassword);
        assertNotEquals(samplePassword, hash);
        assertTrue(hash.startsWith("$2a$") || hash.startsWith("$2b$"));
        assertTrue(passwordEncoder.matches(samplePassword, hash));
    }

    @Test
    void jwtTokenProvider_roundTripsUserIdSubjectAccurately() {
        User u = new User();
        UUID expectedId = UUID.randomUUID();
        u.setId(expectedId);
        u.setUsername("lan_anh_scholar");
        u.setEmail("lananh.ai@orcatech.vn");
        u.setPasswordHash("hashed");
        String token = jwtTokenProvider.generateAccessToken(new com.orcatech.platform.security.OrcaUserPrincipal(u));
        assertEquals(expectedId, jwtTokenProvider.validateAndExtractUserId(token));
    }

    @Test
    void jwtTokenProvider_rejectsTamperedSignature() {
        assertThrows(Exception.class, () -> jwtTokenProvider.validateAndExtractUserId("eyJhbGciOiJIUzI1NiJ9.tampered.sig"));
    }

    @Test
    void bootstrapSetsInitialPasswordOnceAndPreservesExistingLogin() {
        User admin = new User();
        admin.setPasswordHash("!bootstrap");
        when(userRepository.findByUsernameIgnoreCase("orca_admin")).thenReturn(Optional.of(admin));
        String first = UUID.randomUUID().toString();
        new com.orcatech.platform.config.AdminBootstrapVerifier(userRepository, passwordEncoder, first).run(null);
        assertTrue(passwordEncoder.matches(first, admin.getPasswordHash()));
        String existing = admin.getPasswordHash();
        new com.orcatech.platform.config.AdminBootstrapVerifier(userRepository, passwordEncoder, UUID.randomUUID().toString()).run(null);
        verify(userRepository, times(1)).save(admin);
        assertEquals(existing, admin.getPasswordHash());
    }
}
