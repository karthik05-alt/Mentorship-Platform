package com.careerbridge.careerbridge.entity;

import jakarta.persistence.*;
import lombok.AllArgsConstructor;
import lombok.Builder;
import lombok.Data;
import lombok.NoArgsConstructor;
import java.util.List;

@Entity
@Table(name = "mentor_profiles")

@NoArgsConstructor
@AllArgsConstructor
@Builder
@Data
public class MentorProfile {

    @Id
    @GeneratedValue(strategy = GenerationType.IDENTITY)
    private Long id;

    @Column(name = "user_id", nullable = false, unique = true)
    private Long userId;

    private String phone;
    private String country;
    private String city;

    @Column(name = "profile_photo")
    private String profilePhoto;

    @Column(name = "job_title")
    private String jobTitle;

    private String company;
    private String industry;

    @Column(name = "functional_area")
    private String functionalArea;

    private String expertise;

    private String experience;

    @ElementCollection
    @CollectionTable(name = "mentor_skills", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "skill")
    private List<String> skills;

    @Column(name = "expertise_level")
    private String expertiseLevel;

    @Column(name = "primary_domain")
    private String primaryDomain;

    @Column(name = "secondary_domain")
    private String secondaryDomain;

    @ElementCollection
    @CollectionTable(name = "mentor_secondary_skills", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "skill")
    private List<String> secondarySkills;

    @ElementCollection
    @CollectionTable(name = "mentor_supported_goals", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "goal")
    private List<String> supportedCareerGoals;

    @ElementCollection
    @CollectionTable(name = "mentor_mentorship_types", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "type")
    private List<String> mentorshipTypes;

    @ElementCollection
    @CollectionTable(name = "mentor_languages", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "language")
    private List<String> languages;

    @ElementCollection
    @CollectionTable(name = "mentor_preferred_levels", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "level")
    private List<String> preferredStudentLevels;

    @ElementCollection
    @CollectionTable(name = "mentor_formats", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "format")
    private List<String> mentoringFormats;

    @ElementCollection
    @CollectionTable(name = "mentor_detailed_availability", joinColumns = @JoinColumn(name = "mentor_profile_id"))
    @Column(name = "avail")
    private List<String> detailedAvailability;

    @Column(name = "student_capacity")
    private Integer studentCapacity;

    @Column(name = "current_mentee_count")
    private Integer currentMenteeCount;

    @Column(name = "average_rating")
    private Double averageRating;

    @Column(name = "rating_count")
    private Integer ratingCount;

    private String motivation;

    @Column(name = "mentorship_expectations", columnDefinition = "TEXT")
    private String mentorshipExpectations;

    private String portfolio;

    @Column(name = "resume_url")
    private String resumeUrl;

    @Column(columnDefinition = "TEXT")
    private String bio;

    private String availability;

    @Column(name = "linkedin_url")
    private String linkedinUrl;

}