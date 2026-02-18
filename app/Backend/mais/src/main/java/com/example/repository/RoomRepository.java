package com.example.repository;

import com.example.entity.Room;
import com.example.entity.Faculty;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.UUID;
import java.util.Optional;

@Repository
public interface RoomRepository extends JpaRepository<Room, UUID> {
    Optional<Room> findByFacultyAndName(Faculty faculty, String name);
}
