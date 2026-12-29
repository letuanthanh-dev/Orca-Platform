package com.orcatech.platform.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "tags")
public class Tag {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 64)
    private String slug;

    @Column(name = "display_name", nullable = false, length = 64)
    private String displayName;

    public Integer getId() { return id; }
    public String getSlug() { return slug; }
    public String getDisplayName() { return displayName; }
}
