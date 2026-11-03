package com.careerbridge.careerbridge.dto;

import lombok.AllArgsConstructor;
import lombok.Data;

@Data
@AllArgsConstructor
public class MentorRecommendation {

    private Long mentorId;
    private Long userId;
    private String expertise;
    private String experience;
    private String bio;
    private String availability;
    private String linkedinUrl;
    private double matchScore;
}