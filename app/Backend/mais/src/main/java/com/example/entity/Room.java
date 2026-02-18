package com.example.entity;

import com.fasterxml.jackson.annotation.JsonIgnoreProperties;
import jakarta.persistence.*;
import java.util.UUID;

@Entity
@Table(name = "Room", uniqueConstraints = {
    @UniqueConstraint(columnNames = {"faculty_id", "name"})
})
public class Room {

    @Id
    @GeneratedValue
    @Column(name = "room_id", updatable = false, nullable = false)
    private UUID roomId;

    @ManyToOne(fetch = FetchType.LAZY)
    @JoinColumn(name = "faculty_id", nullable = false)
    @JsonIgnoreProperties({"rooms", "teachers", "students", "hibernateLazyInitializer", "handler"})
    private Faculty faculty;

    @Column(nullable = false, length = 100)
    private String name;

    @Column
    private Integer capacity;

    @Column(name = "is_free")
    private Boolean isFree = true;

    // ===== Getters & Setters =====
    public UUID getRoomId() { return roomId; }
    public void setRoomId(UUID roomId) { this.roomId = roomId; }

    public Faculty getFaculty() { return faculty; }
    public void setFaculty(Faculty faculty) { this.faculty = faculty; }

    public String getName() { return name; }
    public void setName(String name) { this.name = name; }

    public Integer getCapacity() { return capacity; }
    public void setCapacity(Integer capacity) { this.capacity = capacity; }

    public Boolean getIsFree() { return isFree; }
    public void setIsFree(Boolean isFree) { this.isFree = isFree; }
}
