package com.orcatech.platform.entity;

import jakarta.persistence.*;

@Entity
@Table(name = "categories")
public class Category {
    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Integer id;

    @Column(nullable = false, unique = true, length = 64)
    private String slug;

    @Column(name = "name_vi", nullable = false, length = 100)
    private String nameVi;

    @Column(name = "name_en", nullable = false, length = 100)
    private String nameEn;

    public Integer getId() { return id; }
    public String getSlug() { return slug; }
    public String getNameVi() { return nameVi; }
    public String getNameEn() { return nameEn; }
}
