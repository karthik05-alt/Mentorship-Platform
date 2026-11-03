package com.careerbridge.careerbridge.repository;

import com.careerbridge.careerbridge.entity.Mentorship;
import org.springframework.data.jpa.repository.JpaRepository;
import org.springframework.stereotype.Repository;

import java.util.List;

@Repository
public interface MentorshipRepository extends JpaRepository<Mentorship, Long> {
    List<Mentorship> findByStudentId(Long studentId);
    List<Mentorship> findByMentorId(Long mentorId);
}
