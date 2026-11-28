import { apiGet } from "./apiClient";
import { mentors, type Mentor } from "@/data/mockData";

// Backend recommendation response
interface BackendRecommendedMentor {
  mentorId: number;
  name: string;
  jobTitle: string;
  company: string;
  domain: string;
  experience: number;
  rating: number;
  profilePhoto: string | null;
  matchScore: number;
  skillMatch: number;
  goalMatch: number;
  domainMatch: number;
  ratingScore: number;
  experienceScore: number;
  matchedSkills: string[];
  reasons: string[];
}

// Convert backend mentor data into the frontend Mentor format
function mapBackendMentor(
  mentor: BackendRecommendedMentor
): Mentor {
  // Find matching mock mentor to keep existing UI information
  const mockMentor = mentors.find(
    (m) => m.id === `m${mentor.mentorId}`
  );

  return {
    // Backend data
    id: `m${mentor.mentorId}`,
    experience: mentor.experience,
    skills: mentor.matchedSkills || [], // Just show matched skills or full skills (we'll just use matched skills for highlight)
    matchPercentage: mentor.matchScore,
    bio: mockMentor?.bio || `Professional mentor in ${mentor.domain}`,

    // From backend
    name: mentor.name || `Mentor ${mentor.mentorId}`,
    title: mentor.jobTitle || "Professional Mentor",
    company: mentor.company || "Industry",
    domain: mentor.domain || "Technology",

    availability: mockMentor?.availability ?? "Medium",
    availabilitySlots: mockMentor?.availabilitySlots ?? ["Weekends"],

    avgResponseHours: mockMentor?.avgResponseHours ?? 24,
    rating: mentor.rating || 4.5,
    sessions: mockMentor?.sessions ?? 0,
    location: mockMentor?.location ?? "India",

    // Use dynamic breakdown from backend
    breakdown: [
      {
        factor: "Skill Match",
        weight: 40,
        score: mentor.skillMatch,
      },
      {
        factor: "Career Goal Match",
        weight: 25,
        score: mentor.goalMatch,
      },
      {
        factor: "Domain Match",
        weight: 15,
        score: mentor.domainMatch,
      },
      {
        factor: "Mentor Rating",
        weight: 10,
        score: mentor.ratingScore,
      },
      {
        factor: "Mentor Experience",
        weight: 10,
        score: mentor.experienceScore,
      },
    ],

    reasons: mentor.reasons || ["Recommended based on your profile match"],
  };
}

/**
 * Get all mentors
 */
export const fetchMentors = () =>
  apiGet<Mentor[]>("/mentors", mentors);

/**
 * Get recommended mentors for the logged-in student
 *
 * Backend endpoint:
 * GET /api/recommendations/student/{studentId}
 *
 * Current frontend demo student:
 * s1 → backend student/user ID 1
 */
export const fetchRecommendedMentors = async (
  studentId: string
): Promise<Mentor[]> => {
  // Convert frontend ID (s1) to backend ID (1)
  const backendStudentId =
    studentId === "s1"
      ? "1"
      : studentId.replace(/^s/, "");

    const response = await apiGet<{ recommendations: BackendRecommendedMentor[] }>(
    `/recommendations/student/${backendStudentId}`,
    { recommendations: [] }
  );

  return response.recommendations.map(mapBackendMentor);
};

/**
 * Get a mentor by ID
 */
export const fetchMentorById = (id: string) =>
  apiGet<Mentor | undefined>(
    `/mentors/${id}`,
    mentors.find((m) => m.id === id)
  );

export const deleteMentorProfile = async (mentorId: string | number) => {
  const dbId = String(mentorId).replace(/[^0-9]/g, '');
  const { apiDelete } = await import("./apiClient");
  return apiDelete<{ success: boolean; message: string }>(`/mentor-profiles/${dbId}`, {
    "x-user-role": "ADMIN",
  });
};

export const updateMentorProfile = async (
  mentorId: string | number,
  data: Partial<Mentor> & Record<string, any>,
  headers: Record<string, string> = {}
) => {
  const dbId = String(mentorId).replace(/[^0-9]/g, '');
  const res = await fetch(`http://localhost:8081/api/mentor/${dbId}/profile`, {
    method: 'PUT',
    headers: {
      'Content-Type': 'application/json',
      ...headers,
    },
    body: JSON.stringify(data),
  });

  const responseData = await res.json().catch(() => ({}));
  if (!res.ok) {
    throw new Error(responseData?.message || `Failed to update mentor profile: ${res.status}`);
  }
  return responseData;
};
