package com.orcatech.platform.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "roles")
public class Role {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Short id;

    @Column(nullable = false, unique = true, length = 32)
    private String code;

    @Column(nullable = false, length = 160)
    private String description;

    public Role() {}
    public Role(Short id, String code, String description) {
        this.id = id;
        this.code = code;
        this.description = description;
    }
    public Short getId() { return id; }
    public String getCode() { return code; }
    public String getDescription() { return description; }
}
