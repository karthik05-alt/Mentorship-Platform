package com.careerbridge.careerbridge.service;

import com.careerbridge.careerbridge.entity.Mentorship;
import com.careerbridge.careerbridge.entity.MentorshipStatus;
import com.careerbridge.careerbridge.repository.MentorProfileRepository;
import com.careerbridge.careerbridge.repository.MentorshipRepository;
import com.careerbridge.careerbridge.repository.StudentProfileRepository;
import com.careerbridge.careerbridge.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class MentorshipService {

    private final MentorshipRepository mentorshipRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final MentorProfileRepository mentorProfileRepository;

    private boolean isStudentValid(Long studentId) {
        return userRepository.existsById(studentId) || studentProfileRepository.existsById(studentId);
    }

    private boolean isMentorValid(Long mentorId) {
        return userRepository.existsById(mentorId) || mentorProfileRepository.existsById(mentorId);
    }

    public ResponseEntity<?> requestMentorship(Mentorship mentorship) {
        if (mentorship.getStudentId() == null || !isStudentValid(mentorship.getStudentId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Student not found with ID: " + mentorship.getStudentId());
        }
        if (mentorship.getMentorId() == null || !isMentorValid(mentorship.getMentorId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Mentor not found with ID: " + mentorship.getMentorId());
        }

        mentorship.setStatus(MentorshipStatus.PENDING);
        Mentorship saved = mentorshipRepository.save(mentorship);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    public ResponseEntity<?> getMentorshipsByStudent(Long studentId) {
        if (!isStudentValid(studentId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Student not found with ID: " + studentId);
        }
        List<Mentorship> mentorships = mentorshipRepository.findByStudentId(studentId);
        return ResponseEntity.ok(mentorships);
    }

    public ResponseEntity<?> getMentorshipsByMentor(Long mentorId) {
        if (!isMentorValid(mentorId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Mentor not found with ID: " + mentorId);
        }
        List<Mentorship> mentorships = mentorshipRepository.findByMentorId(mentorId);
        return ResponseEntity.ok(mentorships);
    }

    public ResponseEntity<?> updateStatus(Long id, String statusStr) {
        Optional<Mentorship> optionalMentorship = mentorshipRepository.findById(id);
        if (optionalMentorship.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Mentorship request not found with ID: " + id);
        }

        try {
            MentorshipStatus newStatus = MentorshipStatus.valueOf(statusStr.toUpperCase());
            Mentorship mentorship = optionalMentorship.get();
            mentorship.setStatus(newStatus);
            Mentorship updated = mentorshipRepository.save(mentorship);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body("Invalid status value. Allowed: PENDING, ACCEPTED, REJECTED, COMPLETED");
        }
    }
}
