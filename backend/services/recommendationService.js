const mysql = require('mysql2/promise');

const pool = mysql.createPool({
  host: process.env.DB_HOST || 'localhost',
  user: process.env.DB_USER || 'root',
  password: process.env.DB_PASSWORD || '1234',
  database: process.env.DB_NAME || 'careerbridge',
  waitForConnections: true,
  connectionLimit: 10,
  queueLimit: 0
});

// Helper to normalize strings: lowercase, trim, strip extra whitespace
const normalize = (str) => (str ? str.toString().toLowerCase().trim() : '');

// 1. Skill Match - 40%
// Formula: matching student skills / total unique student skills * 100
function calculateSkillMatch(studentSkills, mentorSkills) {
  if (!studentSkills || studentSkills.length === 0) {
    return { score: 0, matchedSkills: [] };
  }
  if (!mentorSkills || mentorSkills.length === 0) {
    return { score: 0, matchedSkills: [] };
  }

  const sSkills = studentSkills.map(normalize).filter(Boolean);
  const mSkills = mentorSkills.map(normalize).filter(Boolean);

  const uniqueStudentSkills = [...new Set(sSkills)];
  if (uniqueStudentSkills.length === 0) {
    return { score: 0, matchedSkills: [] };
  }

  const matchedSkillsNormalized = uniqueStudentSkills.filter(sk => mSkills.includes(sk));
  const score = (matchedSkillsNormalized.length / uniqueStudentSkills.length) * 100;

  // Preserve original casing from studentSkills for display
  const matchedDisplaySkills = [...new Set(
    studentSkills.filter(sk => mSkills.includes(normalize(sk)))
  )];

  return {
    score: Math.min(Math.round(score * 10) / 10, 100),
    matchedSkills: matchedDisplaySkills
  };
}

// 2. Career Goal Match - 25%
// Exact = 100, Related = 60, Unrelated = 20
function calculateGoalMatch(studentGoal, mentorGoals) {
  if (!studentGoal || !mentorGoals || mentorGoals.length === 0) return 20;

  const sGoal = normalize(studentGoal);
  const mGoals = mentorGoals.map(normalize).filter(Boolean);

  if (mGoals.includes(sGoal)) {
    return 100;
  }

  // Check for related or overlapping goal terms
  const sGoalWords = sGoal.split(/\s+/).filter(w => w.length > 2);
  for (const mGoal of mGoals) {
    if (mGoal.includes(sGoal) || sGoal.includes(mGoal)) return 60;
    const mGoalWords = mGoal.split(/\s+/).filter(w => w.length > 2);
    const overlap = sGoalWords.filter(w => mGoalWords.includes(w));
    if (overlap.length > 0) return 60;
  }

  return 20;
}

// 3. Domain Match - 15%
// Exact = 100, Related = 60, Unrelated = 20
// Primary and secondary domains can be considered.
// Department must NOT be used as a scoring factor.
// Do not use 80 for secondary/primary matches.
function calculateDomainMatch(studentPrimary, studentSecondary, mentorPrimary, mentorSecondary) {
  const sPrim = normalize(studentPrimary);
  const sSec = normalize(studentSecondary);
  const mPrim = normalize(mentorPrimary);
  const mSec = normalize(mentorSecondary);

  if (!sPrim && !sSec) return 20;

  // Exact match
  if (sPrim && mPrim && sPrim === mPrim) return 100;

  // Related match: cross matches or secondary matches
  if (
    (sPrim && mSec && sPrim === mSec) ||
    (sSec && mPrim && sSec === mPrim) ||
    (sSec && mSec && sSec === mSec)
  ) {
    return 60;
  }

  // Related match: domain key terms overlap
  const sPrimWords = sPrim.split(/\s+/).filter(w => w.length > 2);
  const mPrimWords = mPrim.split(/\s+/).filter(w => w.length > 2);
  if (sPrimWords.some(w => mPrimWords.includes(w))) {
    return 60;
  }

  return 20;
}

// 4. Mentor Rating Score - 10%
// 5/5 = 100, 4/5 = 80, 3/5 = 60, etc.
// Neutral fallback for scoring: 60 (3/5)
function calculateRatingScore(rating) {
  if (rating === null || rating === undefined || rating === 0) {
    return 60; // neutral fallback for unrated mentors
  }
  const score = (rating / 5) * 100;
  return Math.min(Math.round(score), 100);
}

// 5. Experience Score - 10%
// 0–2 = 40, 3–5 = 60, 6–10 = 80, 11–15 = 90, 15+ = 100
function calculateExperienceScore(experienceStr) {
  if (!experienceStr) return 40;
  const match = experienceStr.toString().match(/\d+/);
  if (!match) return 40;

  const years = parseInt(match[0], 10);
  if (years <= 2) return 40;
  if (years <= 5) return 60;
  if (years <= 10) return 80;
  if (years <= 15) return 90;
  return 100;
}

function formatExperience(experienceStr) {
  if (!experienceStr) return "0 years";
  const str = experienceStr.toString().trim();
  if (str.toLowerCase().includes("year")) return str;
  return `${str} years`;
}

// Weighted Model:
// Skill Match 40% + Career Goal 25% + Domain Match 15% + Mentor Rating 10% + Experience 10%
function calculateWeightedScore(student, mentor) {
  const { score: skillMatchScore, matchedSkills } = calculateSkillMatch(student.skills, mentor.skills);
  const goalMatchScore = calculateGoalMatch(student.careerGoal, mentor.supportedGoals);
  const domainMatchScore = calculateDomainMatch(
    student.primaryDomain,
    student.secondaryDomain,
    mentor.primaryDomain,
    mentor.secondaryDomain
  );
  const ratingScore = calculateRatingScore(mentor.rating);
  const experienceScore = calculateExperienceScore(mentor.experience);

  const finalScore =
    (skillMatchScore * 0.40) +
    (goalMatchScore * 0.25) +
    (domainMatchScore * 0.15) +
    (ratingScore * 0.10) +
    (experienceScore * 0.10);

  // Recommendation reasons based strictly on scoring thresholds
  const reasons = [];
  if (skillMatchScore >= 80) reasons.push("Strong skill match");
  if (domainMatchScore === 100) reasons.push("Same career domain");
  if (goalMatchScore === 100) reasons.push("Career goal matches");
  if (ratingScore >= 90) reasons.push("Highly rated mentor");
  if (experienceScore >= 80) reasons.push("Experienced mentor");
  reasons.push("Available capacity");

  return {
    finalScore: Math.round(finalScore * 10) / 10,
    skillMatchScore,
    goalMatchScore,
    domainMatchScore,
    ratingScore,
    experienceScore,
    matchedSkills,
    reasons
  };
}

async function getTopMentorRecommendations(studentId) {
  try {
    // 1. Fetch real student from MySQL
    const [students] = await pool.query(`
      SELECT s.id, s.user_id, s.primary_career_domain, s.secondary_career_domain, s.primary_career_goal
      FROM student_profiles s
      WHERE s.id = ? OR s.user_id = ?
      ORDER BY (s.id = ?) DESC
      LIMIT 1
    `, [studentId, studentId, studentId]);

    if (students.length === 0) {
      throw new Error("Student not found");
    }
    const student = students[0];

    // Fetch student skills from student_primary_skills
    const [studentSkillsRaw] = await pool.query(
      "SELECT skill FROM student_primary_skills WHERE student_profile_id = ?",
      [student.id]
    );
    student.skills = studentSkillsRaw.map(s => s.skill);

    const parsedStudent = {
      id: student.id,
      primaryDomain: student.primary_career_domain,
      secondaryDomain: student.secondary_career_domain,
      careerGoal: student.primary_career_goal,
      skills: student.skills
    };

    // 2. Fetch eligible mentors from MySQL:
    // - Available (not 'Unavailable')
    // - Has remaining capacity (current_mentee_count < student_capacity)
    // - Not already assigned to selected student in PENDING, ACCEPTED, ACTIVE, or ADMIN_SELECTED
    // - Has job title and primary domain
    const [mentors] = await pool.query(`
      SELECT m.id, m.user_id, u.name, m.job_title, m.company, m.primary_domain, m.secondary_domain,
             m.experience, m.average_rating, m.profile_photo, m.availability
      FROM mentor_profiles m
      JOIN users u ON m.user_id = u.id
      WHERE IFNULL(m.availability, 'Available') != 'Unavailable'
        AND (CASE WHEN IFNULL(m.student_capacity, 0) <= 0 THEN 5 ELSE m.student_capacity END) > IFNULL(m.current_mentee_count, 0)
        AND m.job_title IS NOT NULL
        AND m.primary_domain IS NOT NULL
        AND NOT EXISTS (
          SELECT 1 FROM mentorships 
          WHERE mentor_id = m.id AND student_id = ? AND status IN ('PENDING', 'ACCEPTED', 'ACTIVE', 'ADMIN_SELECTED')
        )
    `, [student.id]);

    const recommendations = [];

    for (const m of mentors) {
      // Mentor skills from mentor_skills
      const [mentorSkillsRaw] = await pool.query(
        "SELECT skill FROM mentor_skills WHERE mentor_profile_id = ?",
        [m.id]
      );
      // Mentor goals from mentor_supported_goals
      const [mentorGoalsRaw] = await pool.query(
        "SELECT goal FROM mentor_supported_goals WHERE mentor_profile_id = ?",
        [m.id]
      );

      const parsedMentor = {
        id: m.id,
        name: m.name,
        jobTitle: m.job_title,
        company: m.company,
        primaryDomain: m.primary_domain,
        secondaryDomain: m.secondary_domain,
        experience: m.experience,
        rating: m.average_rating,
        profilePhoto: m.profile_photo,
        skills: mentorSkillsRaw.map(s => s.skill),
        supportedGoals: mentorGoalsRaw.map(g => g.goal)
      };

      const scores = calculateWeightedScore(parsedStudent, parsedMentor);
      const hasRating = m.average_rating !== null && m.average_rating !== undefined && m.average_rating > 0;

      recommendations.push({
        mentorId: m.id,
        name: parsedMentor.name,
        title: parsedMentor.jobTitle,
        company: parsedMentor.company || "Independent",
        domain: parsedMentor.primaryDomain,
        experience: formatExperience(parsedMentor.experience),
        rating: hasRating ? m.average_rating : null,
        hasRating: hasRating,
        availability: m.availability || "Available",
        matchScore: scores.finalScore,
        matchPercentage: scores.finalScore,
        scoreBreakdown: {
          skillMatch: scores.skillMatchScore,
          goalMatch: scores.goalMatchScore,
          domainMatch: scores.domainMatchScore,
          ratingScore: scores.ratingScore,
          experienceScore: scores.experienceScore
        },
        skillScore: scores.skillMatchScore,
        careerGoalScore: scores.goalMatchScore,
        domainScore: scores.domainMatchScore,
        ratingScore: scores.ratingScore,
        experienceScore: scores.experienceScore,
        matchedSkills: scores.matchedSkills,
        matchingSkills: scores.matchedSkills,
        reasons: scores.reasons
      });
    }

    // Sort descending by matchScore, then skillScore, ratingScore, experienceScore
    recommendations.sort((a, b) => {
      if (b.matchScore !== a.matchScore) return b.matchScore - a.matchScore;
      if (b.skillScore !== a.skillScore) return b.skillScore - a.skillScore;
      if (b.ratingScore !== a.ratingScore) return b.ratingScore - a.ratingScore;
      return b.experienceScore - a.experienceScore;
    });

    return {
      studentId: student.id,
      recommendations: recommendations.slice(0, 5)
    };
  } catch (error) {
    console.error(`[RECOMMENDATION ERROR]\nStudent ID: ${studentId}\nDatabase error: ${error.message}\nSQL: ${error.sql || 'N/A'}`);
    throw error;
  }
}

module.exports = {
  getTopMentorRecommendations,
  calculateSkillMatch,
  calculateGoalMatch,
  calculateDomainMatch,
  calculateRatingScore,
  calculateExperienceScore,
  calculateWeightedScore
};
