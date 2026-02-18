package com.example.repository;

import com.example.entity.SubjectEnrollmentRequest;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.data.jpa.repository.Query;
import org.springframework.data.repository.query.Param;

import java.util.List;
import java.util.Optional;
import java.util.UUID;

public interface SubjectEnrollmentRequestRepository extends JpaRepository<SubjectEnrollmentRequest, UUID> {

    // Find all requests by student
    List<SubjectEnrollmentRequest> findByStudent_StudentIdOrderByRequestedAtDesc(UUID studentId);

    // Find all requests by student and status
    List<SubjectEnrollmentRequest> findByStudent_StudentIdAndStatusOrderByRequestedAtDesc(
        UUID studentId, 
        SubjectEnrollmentRequest.RequestStatus status
    );

    // Find all requests by subject
    List<SubjectEnrollmentRequest> findBySubject_SubjectIdOrderByRequestedAtDesc(UUID subjectId);

    // Find specific request for student and subject
    Optional<SubjectEnrollmentRequest> findByStudent_StudentIdAndSubject_SubjectId(UUID studentId, UUID subjectId);

    // Find all pending requests (for admin review)
    List<SubjectEnrollmentRequest> findByStatusOrderByRequestedAtAsc(SubjectEnrollmentRequest.RequestStatus status);

    // Find all approved requests by student (actual enrollments)
    @Query("SELECT ser FROM SubjectEnrollmentRequest ser WHERE ser.student.studentId = :studentId AND ser.status = 'approved'")
    List<SubjectEnrollmentRequest> findApprovedEnrollmentsByStudent(@Param("studentId") UUID studentId);

    // Find all approved requests by subject (students enrolled in subject)
    @Query("SELECT ser FROM SubjectEnrollmentRequest ser WHERE ser.subject.subjectId = :subjectId AND ser.status = 'approved'")
    List<SubjectEnrollmentRequest> findApprovedEnrollmentsBySubject(@Param("subjectId") UUID subjectId);

    // Count approved enrollments for a subject
    @Query("SELECT COUNT(ser) FROM SubjectEnrollmentRequest ser WHERE ser.subject.subjectId = :subjectId AND ser.status = 'approved'")
    long countApprovedEnrollmentsBySubject(@Param("subjectId") UUID subjectId);

    // Find requests by enrollment period
    List<SubjectEnrollmentRequest> findByPeriod_PeriodIdOrderByRequestedAtDesc(UUID periodId);

    // Check if student is enrolled (has approved request) for a subject
    @Query("SELECT CASE WHEN COUNT(ser) > 0 THEN true ELSE false END FROM SubjectEnrollmentRequest ser " +
           "WHERE ser.student.studentId = :studentId AND ser.subject.subjectId = :subjectId AND ser.status = 'approved'")
    boolean isStudentEnrolledInSubject(@Param("studentId") UUID studentId, @Param("subjectId") UUID subjectId);
}
