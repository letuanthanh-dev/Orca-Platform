package com.orcatech.platform.service;

import java.net.URI;
import java.util.Locale;
import java.util.Set;
import java.util.UUID;

/** Validate user-controlled links and CSS class names before storing them. */
final class DisplayInput {
    private DisplayInput() {}

    static String link(String raw, boolean allowMedia) {
        if (raw == null || raw.isBlank()) return null;
        String text = raw.trim();
        if (text.length() > 2048 || text.codePoints().anyMatch(Character::isISOControl))
            throw new IllegalArgumentException("Đường dẫn không hợp lệ.");
        if (allowMedia && text.startsWith("/api/v1/media/")) {
            String id = text.substring("/api/v1/media/".length());
            if (UUID.fromString(id).toString().equalsIgnoreCase(id)) return text;
            throw new IllegalArgumentException("Mã tệp không hợp lệ.");
        }
        URI uri;
        try {
            uri = URI.create(text);
        } catch (IllegalArgumentException error) {
            throw new IllegalArgumentException("Đường dẫn không hợp lệ.");
        }
        if (uri.getScheme() == null || !Set.of("http", "https").contains(uri.getScheme().toLowerCase(Locale.ROOT))
                || uri.getHost() == null || uri.getRawUserInfo() != null || text.contains("'"))
            throw new IllegalArgumentException("Chỉ chấp nhận liên kết HTTP hoặc HTTPS hợp lệ.");
        return uri.toASCIIString();
    }

    static String gradient(String value) {
        if (value == null || value.isBlank()) return "from-sky-400 via-blue-500 to-indigo-600";
        if (value.length() > 120 || !value.matches("[A-Za-z0-9 -]+"))
            throw new IllegalArgumentException("Màu nền không hợp lệ.");
        return value.trim();
    }
}
