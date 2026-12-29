package com.orcatech.platform.config;

import com.orcatech.platform.repository.UserRepository;
import org.springframework.beans.factory.annotation.Value;
import org.springframework.boot.ApplicationArguments;
import org.springframework.boot.ApplicationRunner;
import org.springframework.security.crypto.password.PasswordEncoder;
import org.springframework.stereotype.Component;
import org.springframework.transaction.annotation.Transactional;

@Component
public class AdminBootstrapVerifier implements ApplicationRunner {
    private final UserRepository userRepository;
    private final PasswordEncoder passwordEncoder;
    private final String bootstrapAdminPassword;

    public AdminBootstrapVerifier(
            UserRepository userRepository,
            PasswordEncoder passwordEncoder,
            @Value("${orca.security.bootstrap-admin-password}") String bootstrapAdminPassword
    ) {
        this.userRepository = userRepository;
        this.passwordEncoder = passwordEncoder;
        this.bootstrapAdminPassword = bootstrapAdminPassword;
    }

    @Override
    @Transactional
    public void run(ApplicationArguments args) {
        userRepository.findByUsernameIgnoreCase("orca_admin").ifPresent(admin -> {
            if (!"!bootstrap".equals(admin.getPasswordHash())) return;
            if (bootstrapAdminPassword.isBlank() || bootstrapAdminPassword.length() < 16
                    || bootstrapAdminPassword.getBytes(java.nio.charset.StandardCharsets.UTF_8).length > 72) {
                throw new IllegalArgumentException("ORCA_ADMIN_PASSWORD must be 16–72 bytes");
            }
            admin.setPasswordHash(passwordEncoder.encode(bootstrapAdminPassword));
            userRepository.save(admin);
        });
    }
}
