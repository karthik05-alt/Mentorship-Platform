package com.careerbridge.careerbridge.controller;

import com.careerbridge.careerbridge.dto.MentorRecommendation;
import com.careerbridge.careerbridge.service.RecommendationService;
import lombok.RequiredArgsConstructor;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/recommendations")
@RequiredArgsConstructor
public class RecommendationController {

    private final RecommendationService recommendationService;

    @GetMapping("/student/{userId}")
    public ResponseEntity<List<MentorRecommendation>> getRecommendations(
            @PathVariable Long userId) {

        return ResponseEntity.ok(
                recommendationService.getRecommendations(userId));
    }
}