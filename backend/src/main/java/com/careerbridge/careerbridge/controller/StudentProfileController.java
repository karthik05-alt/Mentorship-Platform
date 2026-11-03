package com.careerbridge.careerbridge.controller;

import com.careerbridge.careerbridge.entity.StudentProfile;
import com.careerbridge.careerbridge.repository.StudentProfileRepository;
import lombok.RequiredArgsConstructor;
import org.springframework.http.HttpStatus;
import org.springframework.http.ResponseEntity;
import org.springframework.web.bind.annotation.*;

import java.util.List;

@RestController
@RequestMapping("/api/student-profiles")
@RequiredArgsConstructor
public class StudentProfileController {

    private final StudentProfileRepository studentProfileRepository;

    @PostMapping
    public ResponseEntity<StudentProfile> createStudentProfile(@RequestBody StudentProfile studentProfile) {
        StudentProfile savedProfile = studentProfileRepository.save(studentProfile);
        return new ResponseEntity<>(savedProfile, HttpStatus.CREATED);
    }

    @GetMapping
    public ResponseEntity<List<StudentProfile>> getAllStudentProfiles() {
        return ResponseEntity.ok(studentProfileRepository.findAll());
    }

    @GetMapping("/{id}")
    public ResponseEntity<StudentProfile> getStudentProfileById(@PathVariable Long id) {
        return studentProfileRepository.findById(id)
                .map(ResponseEntity::ok)
                .orElse(ResponseEntity.notFound().build());
    }

    @PutMapping("/{id}")
    public ResponseEntity<StudentProfile> updateStudentProfile(@PathVariable Long id, @RequestBody StudentProfile profileDetails) {
        return studentProfileRepository.findById(id)
                .map(existingProfile -> {
                    if (profileDetails.getUserId() != null) existingProfile.setUserId(profileDetails.getUserId());
                    if (profileDetails.getPhone() != null) existingProfile.setPhone(profileDetails.getPhone());
                    if (profileDetails.getCountry() != null) existingProfile.setCountry(profileDetails.getCountry());
                    if (profileDetails.getLinkedinUrl() != null) existingProfile.setLinkedinUrl(profileDetails.getLinkedinUrl());
                    if (profileDetails.getCollege() != null) existingProfile.setCollege(profileDetails.getCollege());
                    if (profileDetails.getDegree() != null) existingProfile.setDegree(profileDetails.getDegree());
                    if (profileDetails.getDepartment() != null) existingProfile.setDepartment(profileDetails.getDepartment());
                    if (profileDetails.getCurrentYear() != null) existingProfile.setCurrentYear(profileDetails.getCurrentYear());
                    if (profileDetails.getExpectedGraduationYear() != null) existingProfile.setExpectedGraduationYear(profileDetails.getExpectedGraduationYear());
                    if (profileDetails.getPrimaryCareerGoal() != null) existingProfile.setPrimaryCareerGoal(profileDetails.getPrimaryCareerGoal());
                    if (profileDetails.getPrimaryCareerDomain() != null) existingProfile.setPrimaryCareerDomain(profileDetails.getPrimaryCareerDomain());
                    if (profileDetails.getSecondaryCareerDomain() != null) existingProfile.setSecondaryCareerDomain(profileDetails.getSecondaryCareerDomain());
                    if (profileDetails.getPrimarySkills() != null) existingProfile.setPrimarySkills(profileDetails.getPrimarySkills());
                    if (profileDetails.getSecondaryCareerSkills() != null) existingProfile.setSecondaryCareerSkills(profileDetails.getSecondaryCareerSkills());
                    if (profileDetails.getSkillLevel() != null) existingProfile.setSkillLevel(profileDetails.getSkillLevel());
                    if (profileDetails.getMentorshipNeeds() != null) existingProfile.setMentorshipNeeds(profileDetails.getMentorshipNeeds());
                    if (profileDetails.getResumeUrl() != null) existingProfile.setResumeUrl(profileDetails.getResumeUrl());
                    StudentProfile updatedProfile = studentProfileRepository.save(existingProfile);
                    return ResponseEntity.ok(updatedProfile);
                })
                .orElse(ResponseEntity.notFound().build());
    }

    @DeleteMapping("/{id}")
    public ResponseEntity<Void> deleteStudentProfile(@PathVariable Long id) {
        if (!studentProfileRepository.existsById(id)) {
            return ResponseEntity.notFound().build();
        }
        studentProfileRepository.deleteById(id);
        return ResponseEntity.noContent().build();
    }
}
