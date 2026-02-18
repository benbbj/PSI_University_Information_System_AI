package com.example.service;

import com.example.entity.EnrollmentPeriod;
import com.example.entity.Student;
import com.example.repository.EnrollmentPeriodRepository;
import com.example.repository.PeriodRepository;
import com.example.entity.Period;
import org.springframework.dao.DataAccessException;
import org.springframework.beans.factory.annotation.Autowired;
import org.springframework.stereotype.Service;

import java.time.LocalDateTime;
import java.time.Month;
import java.util.List;
import java.util.Objects;
import java.util.UUID;
import java.util.Optional;

@Service
public class EnrollmentPeriodService {

    @Autowired
    private EnrollmentPeriodRepository enrollmentPeriodRepository;

    @Autowired
    private PeriodRepository periodRepository;

    public EnrollmentPeriod getDefaultPeriodForStudent(Student student, EnrollmentPeriod.EnrollmentType type) {
        if (student == null) return null;
        UUID programId = student.getProgram() != null ? student.getProgram().getProgramId() : null;
        Integer yearOfStudy = student.getCurrentYearOfStudy();
        LocalDateTime now = LocalDateTime.now();

        try {
            // 0) Prefer an explicit in-progress period (new `in_progress` flag) scoped to student/program/year
            List<EnrollmentPeriod> inProgress = enrollmentPeriodRepository.findByEnrollmentTypeAndInProgressTrueOrderByStartDateDesc(type);
            if (inProgress != null && !inProgress.isEmpty()) {
                EnrollmentPeriod matched = matchByScope(inProgress, programId, yearOfStudy);
                if (matched != null) return ensureSemesterAndAcademicYear(matched, now);
            }

            // 1) Prefer an open/active period matching the student's program/year and type
            List<EnrollmentPeriod> open = enrollmentPeriodRepository.findOpenPeriodsForStudent(type, programId, yearOfStudy, now);
            if (open != null && !open.isEmpty()) return ensureSemesterAndAcademicYear(open.get(0), now);

            // 2) Otherwise try the most recent period for the enrollment type
            List<EnrollmentPeriod> recentByType = enrollmentPeriodRepository.findByEnrollmentTypeOrderByStartDateDesc(type);
            if (recentByType != null && !recentByType.isEmpty()) {
                EnrollmentPeriod.Semester currentSem = computeSemester(now);
                String currentAcad = computeAcademicYear(now);
                Optional<EnrollmentPeriod> best = recentByType.stream()
                        .filter(ep -> ep != null && ep.getSemester() == currentSem && Objects.equals(ep.getAcademicYear(), currentAcad))
                        .findFirst();
                if (best.isPresent()) return ensureSemesterAndAcademicYear(best.get(), now);
                return ensureSemesterAndAcademicYear(recentByType.get(0), now);
            }
        } catch (DataAccessException dae) {
            // Fallback: repository or table for EnrollmentPeriod might not exist in DB. Use legacy `Period` table instead.
            try {
                List<Period> inProg = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
                if (inProg != null && !inProg.isEmpty()) return mapPeriodToEnrollmentPeriod(inProg.get(0), now);

                // map EnrollmentPeriod.Semester -> Period.Semester by name
                Period.Semester periodSem = Period.Semester.valueOf(computeSemester(now).name());
                List<Period> recent = periodRepository.findByAcademicYearAndSemesterOrderByCreatedAtDesc(computeAcademicYear(now), periodSem);
                if (recent != null && !recent.isEmpty()) return mapPeriodToEnrollmentPeriod(recent.get(0), now);
            } catch (DataAccessException ex) {
                // If even Period table queries fail, give up and return null
                return null;
            }
        }

        return null;
    }

    public EnrollmentPeriod getMostRecentPeriodByType(EnrollmentPeriod.EnrollmentType type) {
        LocalDateTime now = LocalDateTime.now();

        try {
            // Prefer in-progress period first
            List<EnrollmentPeriod> inProgress = enrollmentPeriodRepository.findByEnrollmentTypeAndInProgressTrueOrderByStartDateDesc(type);
            if (inProgress != null && !inProgress.isEmpty()) return ensureSemesterAndAcademicYear(inProgress.get(0), now);

            List<EnrollmentPeriod> recent = enrollmentPeriodRepository.findByEnrollmentTypeOrderByStartDateDesc(type);
            if (recent == null || recent.isEmpty()) return null;

            EnrollmentPeriod.Semester currentSem = computeSemester(now);
            String currentAcad = computeAcademicYear(now);
            Optional<EnrollmentPeriod> best = recent.stream()
                    .filter(ep -> ep != null && ep.getSemester() == currentSem && Objects.equals(ep.getAcademicYear(), currentAcad))
                    .findFirst();
            return best.orElse(recent.get(0));
        } catch (DataAccessException dae) {
            // Fallback to legacy Period table
            try {
                List<Period> inProg = periodRepository.findByInProgressTrueOrderByCreatedAtDesc();
                if (inProg != null && !inProg.isEmpty()) return mapPeriodToEnrollmentPeriod(inProg.get(0), now);

                // No in-progress; return most recent period (approximate)
                Period.Semester periodSem2 = Period.Semester.valueOf(computeSemester(now).name());
                List<Period> recent = periodRepository.findByAcademicYearAndSemesterOrderByCreatedAtDesc(computeAcademicYear(now), periodSem2);
                if (recent != null && !recent.isEmpty()) return mapPeriodToEnrollmentPeriod(recent.get(0), now);
            } catch (DataAccessException ex) {
                return null;
            }
            return null;
        }
    }

    private EnrollmentPeriod mapPeriodToEnrollmentPeriod(Period p, java.time.LocalDateTime now) {
        if (p == null) return null;
        EnrollmentPeriod ep = new EnrollmentPeriod();
        ep.setPeriodId(p.getPeriodId());
        ep.setName(p.getName());
        ep.setAcademicYear(p.getAcademicYear());
        // convert Period.Semester -> EnrollmentPeriod.Semester
        try {
            ep.setSemester(EnrollmentPeriod.Semester.valueOf(p.getSemester().name()));
        } catch (Exception e) {
            // fallback: default to Winter
            ep.setSemester(EnrollmentPeriod.Semester.Winter);
        }
        ep.setInProgress(p.isInProgress());
        // Best-effort mapping: set start/end to createdAt/updatedAt
        try {
            java.lang.reflect.Method setStart = EnrollmentPeriod.class.getMethod("setStartDate", java.time.LocalDateTime.class);
            java.lang.reflect.Method setEnd = EnrollmentPeriod.class.getMethod("setEndDate", java.time.LocalDateTime.class);
            setStart.invoke(ep, p.getCreatedAt());
            setEnd.invoke(ep, p.getUpdatedAt());
        } catch (NoSuchMethodException nsme) {
            // ignore if EnrollmentPeriod doesn't expose start/end setters
        } catch (Exception ex) {
            // ignore reflection failures
        }
        return ep;
    }

    private EnrollmentPeriod ensureSemesterAndAcademicYear(EnrollmentPeriod ep, LocalDateTime now) {
        if (ep == null) return null;
        EnrollmentPeriod.Semester computed = computeSemester(now);
        String acad = computeAcademicYear(now);
        if (ep.getSemester() == null) ep.setSemester(computed);
        if (ep.getAcademicYear() == null) ep.setAcademicYear(acad);
        return ep;
    }

    // Public helper to normalize a period using current time (useful for controllers before returning)
    public EnrollmentPeriod normalizePeriod(EnrollmentPeriod ep) {
        return ensureSemesterAndAcademicYear(ep, LocalDateTime.now());
    }

    private EnrollmentPeriod.Semester computeSemester(LocalDateTime now) {
        int m = now.getMonthValue();
        // Sep(9) - Feb(2) => Winter, Mar(3) - Jun(6) => Summer
        if (m >= Month.SEPTEMBER.getValue() || m <= Month.FEBRUARY.getValue()) return EnrollmentPeriod.Semester.Winter;
        if (m >= Month.MARCH.getValue() && m <= Month.JUNE.getValue()) return EnrollmentPeriod.Semester.Summer;
        // Fallback: return Summer for July/August
        return EnrollmentPeriod.Semester.Summer;
    }

    private String computeAcademicYear(LocalDateTime now) {
        int year = now.getYear();
        int m = now.getMonthValue();
        // For months Sep(9)-Dec(12): academic year is year/(year+1)
        // For months Jan(1)-Jun(6): academic year is (year-1)/year
        if (m >= Month.SEPTEMBER.getValue()) {
            return String.format("%d/%d", year, year + 1);
        }
        // months Jan-Jun => belongs to previous September's academic year
        return String.format("%d/%d", year - 1, year);
    }

    private EnrollmentPeriod matchByScope(List<EnrollmentPeriod> list, UUID programId, Integer yearOfStudy) {
        if (list == null || list.isEmpty()) return null;
        return list.stream().filter(Objects::nonNull).filter(ep -> {
            boolean progOk = (ep.getProgram() == null) || (programId == null) || Objects.equals(ep.getProgram().getProgramId(), programId);
            boolean yearOk = (ep.getYearOfStudy() == null) || (yearOfStudy == null) || Objects.equals(ep.getYearOfStudy(), yearOfStudy);
            return progOk && yearOk;
        }).findFirst().orElse(null);
    }
}
