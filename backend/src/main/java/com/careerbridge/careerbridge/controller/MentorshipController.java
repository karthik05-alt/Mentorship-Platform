package com.careerbridge.careerbridge.controller;

import com.careerbridge.careerbridge.dto.StatusUpdateRequest;
import com.careerbridge.careerbridge.entity.Mentorship;
import com.careerbridge.careerbridge.repository.MentorshipRepository;
import com.careerbridge.careerbridge.service.MentorshipService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mentorships")
@RequiredArgsConstructor
public class MentorshipController {

    private final MentorshipRepository mentorshipRepository;
    private final MentorshipService mentorshipService;

    @PostMapping
    public ResponseEntity<?> createMentorship(@RequestBody Mentorship mentorship) {
        return mentorshipService.requestMentorship(mentorship);
    }

    @GetMapping
    public ResponseEntity<List<Mentorship>> getAllMentorships() {
        return ResponseEntity.ok(mentorshipRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Mentorship> getMentorshipById(@PathVariable Long id) {
        return mentorshipRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/student/{studentId}")
    public ResponseEntity<?> getMentorshipsByStudent(@PathVariable Long studentId) {
        return mentorshipService.getMentorshipsByStudent(studentId);
    }

    @GetMapping("/mentor/{mentorId}")
    public ResponseEntity<?> getMentorshipsByMentor(@PathVariable Long mentorId) {
        return mentorshipService.getMentorshipsByMentor(mentorId);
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
        return mentorshipService.updateStatus(id, newStatus);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Mentorship> updateMentorship(@PathVariable Long id, @RequestBody Mentorship mentorshipDetails) {
        return mentorshipRepository.findById(id)
                .map(existing -> {
                    if (mentorshipDetails.getStudentId() != null) existing.setStudentId(mentorshipDetails.getStudentId());
                    if (mentorshipDetails.getMentorId() != null) existing.setMentorId(mentorshipDetails.getMentorId());
                    if (mentorshipDetails.getStatus() != null) existing.setStatus(mentorshipDetails.getStatus());
                    if (mentorshipDetails.getStartDate() != null) existing.setStartDate(mentorshipDetails.getStartDate());
                    if (mentorshipDetails.getEndDate() != null) existing.setEndDate(mentorshipDetails.getEndDate());
                    Mentorship updated = mentorshipRepository.save(existing);
                    return ResponseEntity.ok(updated);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMentorship(@PathVariable Long id) {
        if (!mentorshipRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        mentorshipRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
