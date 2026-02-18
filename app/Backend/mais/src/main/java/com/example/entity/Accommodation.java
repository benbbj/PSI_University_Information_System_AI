package com.example.entity;

import jakarta.persistence.*;
import java.time.LocalDateTime;
import java.util.UUID;

@Entity
@Table(name = "Accommodation")
public class Accommodation {

    @Id
    @GeneratedValue
    @Column(name = "accommodation_id", updatable = false, nullable = false)
    private UUID accommodationId;

    @Column(nullable = false)
    private String name;

    private String address;
    private String contact;
    private Integer capacity;
    @Column(columnDefinition = "TEXT")
    private String notes;

    @Column(name = "created_at")
    private LocalDateTime createdAt = LocalDateTime.now();

    // Getters / Setters
    public UUID getAccommodationId() { return accommodationId; }
    public void setAccommodationId(UUID accommodationId) { this.accommodationId = accommodationId; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public String getAddress() { return address; }
    public void setAddress(String address) { this.address = address; }

    public String getContact() { return contact; }
    public void setContact(String contact) { this.contact = contact; }

    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer capacity) { this.capacity = capacity; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }

    public LocalDateTime getCreatedAt() { return createdAt; }
    public void setCreatedAt(LocalDateTime createdAt) { this.createdAt = createdAt; }
}
