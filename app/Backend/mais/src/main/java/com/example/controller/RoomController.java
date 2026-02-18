package com.example.controller;

import com.example.entity.Room;
import com.example.entity.Faculty;
import com.example.repository.RoomRepository;
import com.example.repository.FacultyRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.*;

@RestController
@CrossOrigin(origins = "http://localhost:5173", allowCredentials = "true")
@RequestMapping("/admin/rooms")
public class RoomController {

    private final RoomRepository roomRepository;
    private final FacultyRepository facultyRepository;
    private static final Logger logger = LoggerFactory.getLogger(RoomController.class);

    public RoomController(
            RoomRepository roomRepository,
            FacultyRepository facultyRepository
    ) {
        this.roomRepository = roomRepository;
        this.facultyRepository = facultyRepository;
    }

    // ======================================
    // 🔹 GET all rooms
    // ======================================
    @GetMapping
    public List<Room> getAllRooms() {
        return roomRepository.findAll();
    }

    // ======================================
    // 🔹 GET room by ID
    // ======================================
    @GetMapping("/{roomId}")
    public ResponseEntity<Room> getRoomById(@PathVariable UUID roomId) {
        if (roomId == null) {
            return ResponseEntity.badRequest().body(null);
        }
        logger.debug("Fetching room by id {}", roomId);
        return roomRepository.findById(roomId)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 CREATE room
    // ======================================
    @PostMapping
    public ResponseEntity<?> createRoom(@RequestBody Map<String, Object> payload) {
        try {
            String name = (String) payload.get("name");
            Integer capacity = (Integer) payload.get("capacity");
            Boolean isFree = payload.containsKey("isFree") ? (Boolean) payload.get("isFree") : true;
            Object facultyObj = payload.get("facultyId");
            if (facultyObj == null) {
                return ResponseEntity.badRequest().body(Map.of("error", "facultyId is required"));
            }
            UUID facultyId;
            try {
                facultyId = UUID.fromString((String) facultyObj);
            } catch (Exception ex) {
                return ResponseEntity.badRequest().body(Map.of("error", "Invalid facultyId"));
            }
            Objects.requireNonNull(facultyId);
            Faculty faculty = facultyRepository.findById(facultyId)
                    .orElseThrow(() -> new IllegalArgumentException("Faculty not found"));

            // Check for duplicate room name in the same faculty
            Optional<Room> existingRoom = roomRepository.findByFacultyAndName(faculty, name);
            if (existingRoom.isPresent()) {
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Miestnosť s týmto názvom už v tejto fakulte existuje",
                        "details", "Room with name '" + name + "' already exists in this faculty"
                ));
            }

            Room room = new Room();
            room.setName(name);
            room.setCapacity(capacity);
            room.setIsFree(isFree);
            room.setFaculty(faculty);

            roomRepository.save(room);
            return ResponseEntity.ok(room);
        } catch (Exception e) {
            logger.error("Failed to create room", e);
            return ResponseEntity.badRequest().body(Map.of(
                    "error", "Failed to create room",
                    "details", e.getMessage()
            ));
        }
    }

    // ======================================
    // 🔹 UPDATE room
    // ======================================
    @PutMapping("/{roomId}")
    public ResponseEntity<?> updateRoom(@PathVariable UUID roomId, @RequestBody Map<String, Object> payload) {
        if (roomId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "roomId is required"));
        }
        logger.debug("Updating room {}", roomId);
        return roomRepository.findById(roomId).map(room -> {
            try {
                String newName = payload.containsKey("name") ? (String) payload.get("name") : null;
                Faculty faculty = room.getFaculty();
                
                if (payload.containsKey("facultyId")) {
                    Object fObj = payload.get("facultyId");
                    if (fObj == null) {
                        return ResponseEntity.badRequest().body(Map.of("error", "facultyId cannot be null"));
                    }
                    UUID facultyId;
                    try {
                        facultyId = UUID.fromString((String) fObj);
                    } catch (Exception ex) {
                        return ResponseEntity.badRequest().body(Map.of("error", "Invalid facultyId"));
                    }
                    Objects.requireNonNull(facultyId);
                    faculty = facultyRepository.findById(facultyId)
                            .orElseThrow(() -> new IllegalArgumentException("Faculty not found"));
                }
                
                // Check for duplicate name if name is being changed
                if (newName != null && !newName.equals(room.getName())) {
                    Optional<Room> existingRoom = roomRepository.findByFacultyAndName(faculty, newName);
                    if (existingRoom.isPresent() && !existingRoom.get().getRoomId().equals(roomId)) {
                        return ResponseEntity.badRequest().body(Map.of(
                                "error", "Miestnosť s týmto názvom už v tejto fakulte existuje",
                                "details", "Room with name '" + newName + "' already exists in this faculty"
                        ));
                    }
                    room.setName(newName);
                }
                
                if (payload.containsKey("capacity"))
                    room.setCapacity((Integer) payload.get("capacity"));
                if (payload.containsKey("isFree"))
                    room.setIsFree((Boolean) payload.get("isFree"));
                if (payload.containsKey("facultyId"))
                    room.setFaculty(faculty);

                roomRepository.save(room);
                return ResponseEntity.ok(room);
            } catch (Exception e) {
                logger.error("Failed to update room {}", roomId, e);
                return ResponseEntity.badRequest().body(Map.of(
                        "error", "Failed to update room",
                        "details", e.getMessage()
                ));
            }
        }).orElse(ResponseEntity.notFound().build());
    }

    // ======================================
    // 🔹 DELETE room
    // ======================================
    @DeleteMapping("/{roomId}")
    public ResponseEntity<?> deleteRoom(@PathVariable UUID roomId) {
        if (roomId == null) {
            return ResponseEntity.badRequest().body(Map.of("error", "roomId is required"));
        }
        logger.debug("Deleting room {}", roomId);
        return roomRepository.findById(roomId).map(room -> {
            Objects.requireNonNull(room);
            roomRepository.delete(room);
            return ResponseEntity.ok(Map.of("message", "Room deleted successfully"));
        }).orElse(ResponseEntity.notFound().build());
    }
}
