package com.careerbridge.careerbridge.controller;

import com.careerbridge.careerbridge.dto.StatusUpdateRequest;
import com.careerbridge.careerbridge.entity.Session;
import com.careerbridge.careerbridge.repository.SessionRepository;
import com.careerbridge.careerbridge.service.SessionService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/sessions")
@RequiredArgsConstructor
public class SessionController {

    private final SessionRepository sessionRepository;
    private final SessionService sessionService;

    @PostMapping
    public ResponseEntity<?> createSession(@RequestBody Session session) {
        return sessionService.createSession(session);
    }

    @GetMapping
    public ResponseEntity<List<Session>> getAllSessions() {
        return ResponseEntity.ok(sessionRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Session> getSessionById(@PathVariable Long id) {
        return sessionRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/mentorship/{mentorshipId}")
    public ResponseEntity<?> getSessionsByMentorshipId(@PathVariable Long mentorshipId) {
        return sessionService.getSessionsByMentorshipId(mentorshipId);
    }

    @PutMapping("/{id}/status")
    public ResponseEntity<?> updateStatus(
            @PathVariable Long id,
            @RequestBody(required = false) StatusUpdateRequest request,
            @RequestParam(required = false) String status) {
        String newStatus = (request != null && request.getStatus() != null) ? request.getStatus() : status;
        if (newStatus == null) {
            return ResponseEntity.badRequest().body("Status parameter or request body is required");
        }
        return sessionService.updateStatus(id, newStatus);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Session> updateSession(@PathVariable Long id, @RequestBody Session sessionDetails) {
        return sessionRepository.findById(id)
                .map(existing -> {
                    if (sessionDetails.getMentorshipId() != null) existing.setMentorshipId(sessionDetails.getMentorshipId());
                    if (sessionDetails.getSessionDate() != null) existing.setSessionDate(sessionDetails.getSessionDate());
                    if (sessionDetails.getDuration() != null) existing.setDuration(sessionDetails.getDuration());
                    if (sessionDetails.getTopic() != null) existing.setTopic(sessionDetails.getTopic());
                    if (sessionDetails.getStatus() != null) existing.setStatus(sessionDetails.getStatus());
                    if (sessionDetails.getMeetingLink() != null) existing.setMeetingLink(sessionDetails.getMeetingLink());
                    Session updated = sessionRepository.save(existing);
                    return ResponseEntity.ok(updated);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteSession(@PathVariable Long id) {
        if (!sessionRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        sessionRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
