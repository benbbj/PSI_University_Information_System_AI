package com.example.repository;

import com.example.entity.StudentCharge;
import org.springframework.data.jpa.repository.JpaRepository;
import java.util.List;
import java.util.UUID;

public interface StudentChargeRepository extends JpaRepository<StudentCharge, UUID> {
    List<StudentCharge> findByStudent_StudentId(java.util.UUID studentId);
}
