package com.careerbridge.careerbridge.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Entity
@Table(name = "student_profiles")

@NoArgsConstructor
@AllArgsConstructor
@Builder
@Data
public class StudentProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, unique = true)
    private Long userId;

    private String phone;
    private String country;
    
    @Column(name = "linkedin_url")
    private String linkedinUrl;

    private String college;
    private String degree;
    private String department;
    
    @Column(name = "current_year")
    private String currentYear;

    @Column(name = "expected_graduation_year")
    private Integer expectedGraduationYear;

    @Column(name = "primary_career_goal", columnDefinition = "TEXT")
    private String primaryCareerGoal;

    @Column(name = "primary_career_domain")
    private String primaryCareerDomain;

    @Column(name = "secondary_career_domain")
    private String secondaryCareerDomain;

    @ElementCollection
    @CollectionTable(name = "student_primary_skills", joinColumns = @JoinColumn(name = "student_profile_id"))
    @Column(name = "skill")
    private List<String> primarySkills;

    @ElementCollection
    @CollectionTable(name = "student_secondary_skills", joinColumns = @JoinColumn(name = "student_profile_id"))
    @Column(name = "skill")
    private List<String> secondaryCareerSkills;

    @Column(name = "skill_level")
    private String skillLevel;

    @ElementCollection
    @CollectionTable(name = "student_mentorship_needs", joinColumns = @JoinColumn(name = "student_profile_id"))
    @Column(name = "need")
    private List<String> mentorshipNeeds;

    @Column(name = "resume_url")
    private String resumeUrl;

}