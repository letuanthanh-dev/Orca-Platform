package com.orcatech.platform.entity;

import jakarta.persistence.*;
import org.hibernate.annotations.JdbcTypeCode;
import org.hibernate.type.SqlTypes;
import java.time.OffsetDateTime;
import java.util.UUID;

@Entity
@Table(name = "user_ui_preferences")
public class UserUiPreference {
    @Id
    @Column(name = "user_id")
    private UUID userId;

    @Column(name = "theme_mode", nullable = false, length = 12)
    private String themeMode = "dark";

    @Column(nullable = false, length = 8)
    private String locale = "vi";

    @Column(name = "ultra_wide", nullable = false)
    private boolean ultraWide = true;

    @Column(name = "city_code", nullable = false, length = 32)
    private String cityCode = "quynhon";

    @Column(nullable = false, length = 64)
    private String timezone = "Asia/Ho_Chi_Minh";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "liquid_glass_json", nullable = false, columnDefinition = "jsonb")
    private String liquidGlassJson = "{}";

    @JdbcTypeCode(SqlTypes.JSON)
    @Column(name = "vue_glass_json", nullable = false, columnDefinition = "jsonb")
    private String vueGlassJson = "{}";

    @Column(name = "updated_at", nullable = false)
    private OffsetDateTime updatedAt = OffsetDateTime.now();

    public UUID getUserId() { return userId; }
    public void setUserId(UUID userId) { this.userId = userId; }
    public String getThemeMode() { return themeMode; }
    public void setThemeMode(String themeMode) { this.themeMode = themeMode; }
    public String getLocale() { return locale; }
    public void setLocale(String locale) { this.locale = locale; }
    public boolean isUltraWide() { return ultraWide; }
    public void setUltraWide(boolean ultraWide) { this.ultraWide = ultraWide; }
    public String getCityCode() { return cityCode; }
    public void setCityCode(String cityCode) { this.cityCode = cityCode; }
    public String getTimezone() { return timezone; }
    public void setTimezone(String timezone) { this.timezone = timezone; }
    public String getLiquidGlassJson() { return liquidGlassJson; }
    public void setLiquidGlassJson(String liquidGlassJson) { this.liquidGlassJson = liquidGlassJson; }
    public String getVueGlassJson() { return vueGlassJson; }
    public void setVueGlassJson(String vueGlassJson) { this.vueGlassJson = vueGlassJson; }
    public OffsetDateTime getUpdatedAt() { return updatedAt; }
    public void setUpdatedAt(OffsetDateTime updatedAt) { this.updatedAt = updatedAt; }
}
