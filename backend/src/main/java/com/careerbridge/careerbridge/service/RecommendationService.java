package com.careerbridge.careerbridge.service;

import com.careerbridge.careerbridge.dto.MentorRecommendation;
import com.careerbridge.careerbridge.entity.MentorProfile;
import com.careerbridge.careerbridge.entity.StudentProfile;
import com.careerbridge.careerbridge.repository.MentorProfileRepository;
import com.careerbridge.careerbridge.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.stereotype.Service;

import java.util.Comparator;
import java.util.List;
import java.util.Objects;
import java.util.stream.Collectors;

@Service
@RequiredArgsConstructor
public class RecommendationService {

    private final StudentProfileRepository studentProfileRepository;
    private final MentorProfileRepository mentorProfileRepository;

    public List<MentorRecommendation> getRecommendations(Long userId) {

        StudentProfile student = studentProfileRepository.findAll()
                .stream()
                .filter(profile -> Objects.equals(profile.getUserId(), userId))
                .findFirst()
                .orElseThrow(() -> new RuntimeException(
                        "Student profile not found for userId: " + userId));

        List<MentorProfile> mentors = mentorProfileRepository.findAll();

        return mentors.stream()
                .map(mentor -> {

                    String skillsText = student.getPrimarySkills() != null ? String.join(", ", student.getPrimarySkills()) : "";
                    double skillsScore = calculateKeywordMatch(
                            skillsText,
                            mentor.getExpertise());

                    double careerGoalScore = calculateKeywordMatch(
                            student.getPrimaryCareerGoal(),
                            mentor.getExpertise());

                    double departmentScore = calculateKeywordMatch(
                            student.getDepartment(),
                            mentor.getExpertise());

                    double experienceScore = calculateExperienceScore(mentor.getExperience());

                    double finalScore = (skillsScore * 0.50) +
                            (careerGoalScore * 0.30) +
                            (departmentScore * 0.10) +
                            (experienceScore * 0.10);

                    return new MentorRecommendation(
                            mentor.getId(),
                            mentor.getUserId(),
                            mentor.getExpertise(),
                            mentor.getExperience(),
                            mentor.getBio(),
                            mentor.getAvailability(),
                            mentor.getLinkedinUrl(),
                            Math.round(finalScore * 100.0) / 100.0);
                })
                .sorted(
                        Comparator.comparingDouble(
                                MentorRecommendation::getMatchScore).reversed())
                .collect(Collectors.toList());
    }

    private double calculateKeywordMatch(
            String studentText,
            String mentorText) {

        if (studentText == null ||
                mentorText == null ||
                studentText.isBlank() ||
                mentorText.isBlank()) {
            return 0;
        }

        String[] studentKeywords = studentText
                .toLowerCase()
                .split("[,;\\s]+");

        String mentorExpertise = mentorText.toLowerCase();

        int matchedKeywords = 0;

        for (String keyword : studentKeywords) {

            if (keyword.length() >= 2 &&
                    mentorExpertise.contains(keyword)) {
                matchedKeywords++;
            }
        }

        if (studentKeywords.length == 0) {
            return 0;
        }

        return ((double) matchedKeywords /
                studentKeywords.length) * 100;
    }

    private double calculateExperienceScore(String experience) {
        if (experience == null || experience.isBlank()) {
            return 0;
        }

        switch (experience) {
            case "0–2 years":
            case "0-2 years": 
                return 20.0;
            case "3–5 years":
            case "3-5 years": 
                return 50.0;
            case "6–10 years":
            case "6-10 years": 
                return 80.0;
            case "11–15 years":
            case "11-15 years": 
                return 100.0;
            case "15+ years": 
                return 100.0;
            default:
                try {
                    int years = Integer.parseInt(experience);
                    if (years >= 10) return 100.0;
                    return years * 10.0;
                } catch (NumberFormatException e) {
                    return 0;
                }
        }
    }
}
