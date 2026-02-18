package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "Teachers")
@JsonIgnoreProperties({"hibernateLazyInitializer", "handler"})
public class Teacher {

    @Id
    @GeneratedValue
    @Column(name = "teacher_id", updatable = false, nullable = false)
    private UUID teacherId;

    @OneToOne(cascade = CascadeType.ALL)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnoreProperties({"student", "teacher", "password", "sessionToken", "sessionIpAddress", "sessionUserAgent", "permissions", "hibernateLazyInitializer", "handler"})
    private User user;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_id", nullable = false)
    @JsonIgnoreProperties({"teachers", "students", "dekan", "hibernateLazyInitializer", "handler"})
    private Faculty faculty;

    private String name;
    private String position;
    private String office;
    private String consultation;

    private String phone;
    @Column(name = "birth_date") private LocalDate birthDate;
    private String nationality;

    @Column(name = "consent_data") private String consentData;
    @Column(name = "consent_offers") private String consentOffers;

    // ====== Getters & Setters ======
    public UUID getTeacherId() { return teacherId; }
    public void setTeacherId(UUID teacherId) { this.teacherId = teacherId; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    public Faculty getFaculty() { return faculty; }
    public void setFaculty(Faculty faculty) { this.faculty = faculty; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getPosition() { return position; }
    public void setPosition(String position) { this.position = position; }

    public String getOffice() { return office; }
    public void setOffice(String office) { this.office = office; }

    public String getConsultation() { return consultation; }
    public void setConsultation(String consultation) { this.consultation = consultation; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public LocalDate getBirthDate() { return birthDate; }
    public void setBirthDate(LocalDate birthDate) { this.birthDate = birthDate; }

    public String getNationality() { return nationality; }
    public void setNationality(String nationality) { this.nationality = nationality; }

    public String getConsentData() { return consentData; }
    public void setConsentData(String consentData) { this.consentData = consentData; }

    public String getConsentOffers() { return consentOffers; }
    public void setConsentOffers(String consentOffers) { this.consentOffers = consentOffers; }
}
