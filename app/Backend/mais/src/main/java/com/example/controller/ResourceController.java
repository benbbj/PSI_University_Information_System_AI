package com.example.controller;

import com.example.entity.Student;
import com.example.entity.Teacher;
import com.example.entity.Faculty;
import com.example.repository.StudentRepository;
import com.example.repository.TeacherRepository;
import com.example.repository.FacultyRepository;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import org.slf4j.Logger;
import org.slf4j.LoggerFactory;

import java.util.List;

/**
 * Controller for providing basic resource lists (students, teachers, faculties)
 * Used by thesis management and other features that need dropdown data
 */
@RestController
@RequestMapping("/admin")
public class ResourceController {

    private final StudentRepository studentRepository;
    private final TeacherRepository teacherRepository;
    private final FacultyRepository facultyRepository;
    private static final Logger logger = LoggerFactory.getLogger(ResourceController.class);

    public ResourceController(
            StudentRepository studentRepository,
            TeacherRepository teacherRepository,
            FacultyRepository facultyRepository) {
        this.studentRepository = studentRepository;
        this.teacherRepository = teacherRepository;
        this.facultyRepository = facultyRepository;
    }

    /**
     * Get all students for dropdowns/assignment
     */
    @GetMapping("/students")
    public ResponseEntity<List<Student>> getAllStudents() {
        logger.debug("Fetching all students for dropdown");
        List<Student> students = studentRepository.findAll();
        return ResponseEntity.ok(students);
    }

    /**
     * Get all teachers for dropdowns/assignment
     */
    @GetMapping("/teachers")
    public ResponseEntity<List<Teacher>> getAllTeachers() {
        logger.debug("Fetching all teachers for dropdown");
        List<Teacher> teachers = teacherRepository.findAll();
        return ResponseEntity.ok(teachers);
    }

    /**
     * Get all faculties for dropdowns
     */
    @GetMapping("/faculties")
    public ResponseEntity<List<Faculty>> getAllFaculties() {
        logger.debug("Fetching all faculties for dropdown");
        List<Faculty> faculties = facultyRepository.findAll();
        return ResponseEntity.ok(faculties);
    }
}
