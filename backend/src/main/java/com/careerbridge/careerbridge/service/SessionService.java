package com.careerbridge.careerbridge.service;

import com.careerbridge.careerbridge.entity.Session;
import com.careerbridge.careerbridge.entity.SessionStatus;
import com.careerbridge.careerbridge.repository.MentorshipRepository;
import com.careerbridge.careerbridge.repository.SessionRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.stereotype.Service;

import java.util.List;
import java.util.Optional;

@Service
@RequiredArgsConstructor
public class SessionService {

    private final SessionRepository sessionRepository;
    private final MentorshipRepository mentorshipRepository;

    public ResponseEntity<?> createSession(Session session) {
        if (session.getMentorshipId() == null || !mentorshipRepository.existsById(session.getMentorshipId())) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Mentorship not found with ID: " + session.getMentorshipId());
        }

        if (session.getStatus() == null) {
            session.setStatus(SessionStatus.SCHEDULED);
        }

        Session saved = sessionRepository.save(session);
        return ResponseEntity.status(HttpStatus.CREATED).body(saved);
    }

    public ResponseEntity<?> getSessionsByMentorshipId(Long mentorshipId) {
        if (!mentorshipRepository.existsById(mentorshipId)) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Mentorship not found with ID: " + mentorshipId);
        }
        List<Session> sessions = sessionRepository.findByMentorshipId(mentorshipId);
        return ResponseEntity.ok(sessions);
    }

    public ResponseEntity<?> updateStatus(Long id, String statusStr) {
        Optional<Session> optionalSession = sessionRepository.findById(id);
        if (optionalSession.isEmpty()) {
            return ResponseEntity.status(HttpStatus.NOT_FOUND).body("Session not found with ID: " + id);
        }

        try {
            SessionStatus newStatus = SessionStatus.valueOf(statusStr.toUpperCase());
            Session session = optionalSession.get();
            session.setStatus(newStatus);
            Session updated = sessionRepository.save(session);
            return ResponseEntity.ok(updated);
        } catch (IllegalArgumentException e) {
            return ResponseEntity.badRequest().body("Invalid status value. Allowed: SCHEDULED, COMPLETED, CANCELLED");
        }
    }
}
