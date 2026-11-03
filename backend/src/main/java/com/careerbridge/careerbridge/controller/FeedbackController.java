package com.careerbridge.careerbridge.controller;

import com.careerbridge.careerbridge.entity.Feedback;
import com.careerbridge.careerbridge.repository.FeedbackRepository;
import com.careerbridge.careerbridge.service.FeedbackService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/feedbacks")
@RequiredArgsConstructor
public class FeedbackController {

    private final FeedbackRepository feedbackRepository;
    private final FeedbackService feedbackService;

    @PostMapping
    public ResponseEntity<?> createFeedback(@RequestBody Feedback feedback) {
        return feedbackService.createFeedback(feedback);
    }

    @GetMapping
    public ResponseEntity<List<Feedback>> getAllFeedbacks() {
        return ResponseEntity.ok(feedbackRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<Feedback> getFeedbackById(@PathVariable Long id) {
        return feedbackRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @GetMapping("/session/{sessionId}")
    public ResponseEntity<?> getFeedbacksBySessionId(@PathVariable Long sessionId) {
        return feedbackService.getFeedbacksBySessionId(sessionId);
    }

    @PutMapping("/{id}")
    public ResponseEntity<Feedback> updateFeedback(@PathVariable Long id, @RequestBody Feedback feedbackDetails) {
        return feedbackRepository.findById(id)
                .map(existing -> {
                    if (feedbackDetails.getSessionId() != null) existing.setSessionId(feedbackDetails.getSessionId());
                    if (feedbackDetails.getStudentId() != null) existing.setStudentId(feedbackDetails.getStudentId());
                    if (feedbackDetails.getMentorId() != null) existing.setMentorId(feedbackDetails.getMentorId());
                    if (feedbackDetails.getRating() != null) existing.setRating(feedbackDetails.getRating());
                    if (feedbackDetails.getComments() != null) existing.setComments(feedbackDetails.getComments());
                    Feedback updated = feedbackRepository.save(existing);
                    return ResponseEntity.ok(updated);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteFeedback(@PathVariable Long id) {
        if (!feedbackRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        feedbackRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
