package com.careerbridge.careerbridge.controller;

import com.careerbridge.careerbridge.entity.MentorProfile;
import com.careerbridge.careerbridge.repository.MentorProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/mentor-profiles")
@RequiredArgsConstructor
public class MentorProfileController {

    private final MentorProfileRepository mentorProfileRepository;

    @PostMapping
    public ResponseEntity<MentorProfile> createMentorProfile(@RequestBody MentorProfile mentorProfile) {
        MentorProfile savedProfile = mentorProfileRepository.save(mentorProfile);
        return new ResponseEntity<>(savedProfile, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<MentorProfile>> getAllMentorProfiles() {
        return ResponseEntity.ok(mentorProfileRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<MentorProfile> getMentorProfileById(@PathVariable Long id) {
        return mentorProfileRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<MentorProfile> updateMentorProfile(@PathVariable Long id, @RequestBody MentorProfile profileDetails) {
        return mentorProfileRepository.findById(id)
                .map(existingProfile -> {
                    if (profileDetails.getUserId() != null) existingProfile.setUserId(profileDetails.getUserId());
                    if (profileDetails.getPhone() != null) existingProfile.setPhone(profileDetails.getPhone());
                    if (profileDetails.getCountry() != null) existingProfile.setCountry(profileDetails.getCountry());
                    if (profileDetails.getCity() != null) existingProfile.setCity(profileDetails.getCity());
                    if (profileDetails.getProfilePhoto() != null) existingProfile.setProfilePhoto(profileDetails.getProfilePhoto());
                    if (profileDetails.getJobTitle() != null) existingProfile.setJobTitle(profileDetails.getJobTitle());
                    if (profileDetails.getCompany() != null) existingProfile.setCompany(profileDetails.getCompany());
                    if (profileDetails.getIndustry() != null) existingProfile.setIndustry(profileDetails.getIndustry());
                    if (profileDetails.getFunctionalArea() != null) existingProfile.setFunctionalArea(profileDetails.getFunctionalArea());
                    if (profileDetails.getExpertise() != null) existingProfile.setExpertise(profileDetails.getExpertise());
                    if (profileDetails.getExperience() != null) existingProfile.setExperience(profileDetails.getExperience());
                    if (profileDetails.getSkills() != null) existingProfile.setSkills(profileDetails.getSkills());
                    if (profileDetails.getExpertiseLevel() != null) existingProfile.setExpertiseLevel(profileDetails.getExpertiseLevel());
                    if (profileDetails.getPrimaryDomain() != null) existingProfile.setPrimaryDomain(profileDetails.getPrimaryDomain());
                    if (profileDetails.getSecondaryDomain() != null) existingProfile.setSecondaryDomain(profileDetails.getSecondaryDomain());
                    if (profileDetails.getSecondarySkills() != null) existingProfile.setSecondarySkills(profileDetails.getSecondarySkills());
                    if (profileDetails.getSupportedCareerGoals() != null) existingProfile.setSupportedCareerGoals(profileDetails.getSupportedCareerGoals());
                    if (profileDetails.getMentorshipTypes() != null) existingProfile.setMentorshipTypes(profileDetails.getMentorshipTypes());
                    if (profileDetails.getLanguages() != null) existingProfile.setLanguages(profileDetails.getLanguages());
                    if (profileDetails.getPreferredStudentLevels() != null) existingProfile.setPreferredStudentLevels(profileDetails.getPreferredStudentLevels());
                    if (profileDetails.getMentoringFormats() != null) existingProfile.setMentoringFormats(profileDetails.getMentoringFormats());
                    if (profileDetails.getDetailedAvailability() != null) existingProfile.setDetailedAvailability(profileDetails.getDetailedAvailability());
                    if (profileDetails.getStudentCapacity() != null) existingProfile.setStudentCapacity(profileDetails.getStudentCapacity());
                    if (profileDetails.getCurrentMenteeCount() != null) existingProfile.setCurrentMenteeCount(profileDetails.getCurrentMenteeCount());
                    if (profileDetails.getAverageRating() != null) existingProfile.setAverageRating(profileDetails.getAverageRating());
                    if (profileDetails.getRatingCount() != null) existingProfile.setRatingCount(profileDetails.getRatingCount());
                    if (profileDetails.getMotivation() != null) existingProfile.setMotivation(profileDetails.getMotivation());
                    if (profileDetails.getMentorshipExpectations() != null) existingProfile.setMentorshipExpectations(profileDetails.getMentorshipExpectations());
                    if (profileDetails.getPortfolio() != null) existingProfile.setPortfolio(profileDetails.getPortfolio());
                    if (profileDetails.getResumeUrl() != null) existingProfile.setResumeUrl(profileDetails.getResumeUrl());
                    if (profileDetails.getBio() != null) existingProfile.setBio(profileDetails.getBio());
                    if (profileDetails.getAvailability() != null) existingProfile.setAvailability(profileDetails.getAvailability());
                    if (profileDetails.getLinkedinUrl() != null) existingProfile.setLinkedinUrl(profileDetails.getLinkedinUrl());
                    MentorProfile updatedProfile = mentorProfileRepository.save(existingProfile);
                    return ResponseEntity.ok(updatedProfile);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteMentorProfile(@PathVariable Long id) {
        if (!mentorProfileRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        mentorProfileRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
