package com.example.entity;

import jakarta.persistence.*;
import java.math.BigDecimal;
import java.util.UUID;

@Entity
@Table(name = "AccommodationUnit")
public class AccommodationUnit {

    @Id
    @GeneratedValue
    @Column(name = "unit_id", updatable = false, nullable = false)
    private UUID unitId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "accommodation_id")
    private Accommodation accommodation;

    @Column(name = "unit_identifier")
    private String unitIdentifier;

    @Column(name = "room_type")
    private String roomType;

    private Integer capacity = 1;

    @Column(name = "monthly_cost")
    private BigDecimal monthlyCost;

    @Column(name = "is_available")
    private Boolean isAvailable = true;

    @Column(columnDefinition = "TEXT")
    private String notes;

    // Getters / Setters
    public UUID getUnitId() { return unitId; }
    public void setUnitId(UUID unitId) { this.unitId = unitId; }

    public Accommodation getAccommodation() { return accommodation; }
    public void setAccommodation(Accommodation accommodation) { this.accommodation = accommodation; }

    public String getUnitIdentifier() { return unitIdentifier; }
    public void setUnitIdentifier(String unitIdentifier) { this.unitIdentifier = unitIdentifier; }

    public String getRoomType() { return roomType; }
    public void setRoomType(String roomType) { this.roomType = roomType; }

    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer capacity) { this.capacity = capacity; }

    public BigDecimal getMonthlyCost() { return monthlyCost; }
    public void setMonthlyCost(BigDecimal monthlyCost) { this.monthlyCost = monthlyCost; }

    public Boolean getIsAvailable() { return isAvailable; }
    public void setIsAvailable(Boolean isAvailable) { this.isAvailable = isAvailable; }

    public String getNotes() { return notes; }
    public void setNotes(String notes) { this.notes = notes; }
}
