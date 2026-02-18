package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;

import jakarta.persistence.*;
import java.time.LocalDate;
import java.util.UUID;

@Entity
@Table(name = "Students")
@JsonIgnoreProperties({"hibernateLazyInitializer","handler"})
public class Student {

    @Id
    @GeneratedValue
    @Column(name = "student_id", updatable = false, nullable = false)
    private UUID studentId;

    @OneToOne(cascade = CascadeType.ALL)
    @JoinColumn(name = "user_id", nullable = false)
    @JsonIgnoreProperties({"student", "teacher", "password", "sessionToken", "sessionIpAddress", "sessionUserAgent", "permissions", "hibernateLazyInitializer", "handler"})
    private User user;

    
    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_id", nullable = false)
    @JsonIgnoreProperties({"teachers", "students", "dekan", "hibernateLazyInitializer", "handler"})
    private Faculty faculty;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "program_id")
    @JsonIgnoreProperties({"hibernateLazyInitializer", "handler", "students", "subjects"})
    private Program program;


    private String name;
    @Column(name = "chip_card") private String chipCard;
    @Column(name = "student_number") private String studentNumber;
    @Column(name = "study_number") private String studyNumber;
    @Column(name = "birth_date") private LocalDate birthDate;
    @Column(name = "birth_place") private String birthPlace;
    @Column(name = "personal_id") private String personalId;
    @Column(name = "id_card") private String idCard;
    private String passport;
    private String nationality;
    @Column(name = "marital_status") private String maritalStatus;
    @Column(name = "health_status") private String healthStatus;
    @Column(name = "permanent_address") private String permanentAddress;
    @Column(name = "postal_address") private String postalAddress;
    private String phone;
    @Column(name = "bank_account") private String bankAccount;
    @Column(name = "bank_iban") private String bankIban;
    @Column(name = "consent_data") private String consentData;
    @Column(name = "consent_offers") private String consentOffers;

    @Column(name = "current_year_of_study") private Integer currentYearOfStudy;
    @Column(name = "current_semester") private String currentSemester;

    @Column(name = "variable_symbol_housing") private String variableSymbolHousing;
    @Column(name = "variable_symbol_study", columnDefinition = "TEXT[]") private String[] variableSymbolStudy;
    @Column(name = "variable_symbol_other", columnDefinition = "TEXT[]") private String[] variableSymbolOther;

    // === Getters and Setters ===
    public UUID getStudentId() { return studentId; }
    public void setStudentId(UUID studentId) { this.studentId = studentId; }

    public User getUser() { return user; }
    public void setUser(User user) { this.user = user; }

    // ✅ Faculty
    public Faculty getFaculty() { return faculty; }
    public void setFaculty(Faculty faculty) { this.faculty = faculty; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getChipCard() { return chipCard; }
    public void setChipCard(String chipCard) { this.chipCard = chipCard; }

    public String getStudentNumber() { return studentNumber; }
    public void setStudentNumber(String studentNumber) { this.studentNumber = studentNumber; }

    public String getStudyNumber() { return studyNumber; }
    public void setStudyNumber(String studyNumber) { this.studyNumber = studyNumber; }

    public LocalDate getBirthDate() { return birthDate; }
    public void setBirthDate(LocalDate birthDate) { this.birthDate = birthDate; }

    public String getBirthPlace() { return birthPlace; }
    public void setBirthPlace(String birthPlace) { this.birthPlace = birthPlace; }

    public String getPersonalId() { return personalId; }
    public void setPersonalId(String personalId) { this.personalId = personalId; }

    public String getIdCard() { return idCard; }
    public void setIdCard(String idCard) { this.idCard = idCard; }

    public String getPassport() { return passport; }
    public void setPassport(String passport) { this.passport = passport; }

    public String getNationality() { return nationality; }
    public void setNationality(String nationality) { this.nationality = nationality; }

    public String getMaritalStatus() { return maritalStatus; }
    public void setMaritalStatus(String maritalStatus) { this.maritalStatus = maritalStatus; }

    public String getHealthStatus() { return healthStatus; }
    public void setHealthStatus(String healthStatus) { this.healthStatus = healthStatus; }

    public String getPermanentAddress() { return permanentAddress; }
    public void setPermanentAddress(String permanentAddress) { this.permanentAddress = permanentAddress; }

    public String getPostalAddress() { return postalAddress; }
    public void setPostalAddress(String postalAddress) { this.postalAddress = postalAddress; }

    public String getPhone() { return phone; }
    public void setPhone(String phone) { this.phone = phone; }

    public String getBankAccount() { return bankAccount; }
    public void setBankAccount(String bankAccount) { this.bankAccount = bankAccount; }

    public String getBankIban() { return bankIban; }
    public void setBankIban(String bankIban) { this.bankIban = bankIban; }

    public String getConsentData() { return consentData; }
    public void setConsentData(String consentData) { this.consentData = consentData; }

    public String getConsentOffers() { return consentOffers; }
    public void setConsentOffers(String consentOffers) { this.consentOffers = consentOffers; }

    public Integer getCurrentYearOfStudy() { return currentYearOfStudy; }
    public void setCurrentYearOfStudy(Integer currentYearOfStudy) { this.currentYearOfStudy = currentYearOfStudy; }

    public String getCurrentSemester() { return currentSemester; }
    public void setCurrentSemester(String currentSemester) { this.currentSemester = currentSemester; }

    public String getVariableSymbolHousing() { return variableSymbolHousing; }
    public void setVariableSymbolHousing(String variableSymbolHousing) { this.variableSymbolHousing = variableSymbolHousing; }

    public String[] getVariableSymbolStudy() { return variableSymbolStudy; }
    public void setVariableSymbolStudy(String[] variableSymbolStudy) { this.variableSymbolStudy = variableSymbolStudy; }

    public String[] getVariableSymbolOther() { return variableSymbolOther; }
    public void setVariableSymbolOther(String[] variableSymbolOther) { this.variableSymbolOther = variableSymbolOther; }
    
    public Program getProgram() { return program; }
    public void setProgram(Program program) { this.program = program; }
}
