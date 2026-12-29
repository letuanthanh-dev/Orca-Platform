package com.orcatech.platform.security;

import com.orcatech.platform.entity.User;
import org.springframework.security.core.GrantedAuthority;
import org.springframework.security.core.authority.SimpleGrantedAuthority;
import org.springframework.security.core.userdetails.UserDetails;

import java.util.Collection;
import java.util.UUID;
import java.util.stream.Collectors;

public class OrcaUserPrincipal implements UserDetails {
    private final UUID id;
    private final String username;
    private final String email;
    private final String passwordHash;
    private final boolean active;
    private final Collection<? extends GrantedAuthority> authorities;

    public OrcaUserPrincipal(User user) {
        this.id = user.getId();
        this.username = user.getUsername();
        this.email = user.getEmail();
        this.passwordHash = user.getPasswordHash();
        this.active = user.isActive();
        this.authorities = user.getRoles().stream()
                .map(r -> new SimpleGrantedAuthority(r.getCode()))
                .collect(Collectors.toSet());
    }

    public UUID getId() { return id; }
    public String getEmail() { return email; }

    public boolean hasRole(String roleCode) {
        return authorities.stream().anyMatch(a -> a.getAuthority().equals(roleCode));
    }

    public boolean isAdmin() {
        return hasRole("ROLE_ADMIN");
    }

    public boolean isAdminOrModerator() {
        return hasRole("ROLE_ADMIN") || hasRole("ROLE_MODERATOR");
    }

    @Override public Collection<? extends GrantedAuthority> getAuthorities() { return authorities; }
    @Override public String getPassword() { return passwordHash; }
    @Override public String getUsername() { return username; }
    @Override public boolean isAccountNonExpired() { return true; }
    @Override public boolean isAccountNonLocked() { return active; }
    @Override public boolean isCredentialsNonExpired() { return true; }
    @Override public boolean isEnabled() { return active; }
}
