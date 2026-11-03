package com.careerbridge.careerbridge.service;

import com.careerbridge.careerbridge.entity.Feedback;
import com.careerbridge.careerbridge.repository.FeedbackRepository;
import com.careerbridge.careerbridge.repository.MentorProfileRepository;
import com.careerbridge.careerbridge.repository.SessionRepository;
import com.careerbridge.careerbridge.repository.StudentProfileRepository;
import com.careerbridge.careerbridge.repository.UserRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.util.List;

@Service
@RequiredArgsConstructor
public class FeedbackService {

    private final FeedbackRepository feedbackRepository;
    private final SessionRepository sessionRepository;
    private final UserRepository userRepository;
    private final StudentProfileRepository studentProfileRepository;
    private final MentorProfileRepository mentorProfileRepository;

    private boolean isStudentValid(Long studentId) {
        return userRepository.existsById(studentId) || studentProfileRepository.existsById(studentId);
    }

    private boolean isMentorValid(Long mentorId) {
        return userRepository.existsById(mentorId) || mentorProfileRepository.existsById(mentorId);
    }

    public ResponseEntity<?> createFeedback(Feedback feedback) {
        if (feedback.getSessionId() == null || !sessionRepository.existsById(feedback.getSessionId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Session not found with ID: " + feedback.getSessionId());
        }
        if (feedback.getStudentId() == null || !isStudentValid(feedback.getStudentId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Student not found with ID: " + feedback.getStudentId());
        }
        if (feedback.getMentorId() == null || !isMentorValid(feedback.getMentorId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Mentor not found with ID: " + feedback.getMentorId());
        }

        Feedback saved = feedbackRepository.save(feedback);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    public ResponseEntity<?> getFeedbacksBySessionId(Long sessionId) {
        if (!sessionRepository.existsById(sessionId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Session not found with ID: " + sessionId);
        }
        List<Feedback> feedbacks = feedbackRepository.findBySessionId(sessionId);
        return ResponseEntity.ok(feedbacks);
    }
}
