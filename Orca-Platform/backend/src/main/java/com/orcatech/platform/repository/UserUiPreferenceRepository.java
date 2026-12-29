package com.orcatech.platform.repository;

import com.orcatech.platform.entity.UserUiPreference;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.UUID;

public interface UserUiPreferenceRepository extends JpaRepository<UserUiPreference, UUID> {}
