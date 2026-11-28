import { API_BASE_URL } from "./apiClient";

export interface StudentDashboardData {
  student: {
    id: number | null;
    userId: number;
    name: string;
    email: string;
    domain: string | null;
    college: string | null;
    degree: string | null;
    department: string | null;
    year: string | null;
    resumeUrl: string | null;
  };
  mentor: {
    id: number;
    name: string;
    email: string;
    jobTitle: string;
    company: string;
    domain: string;
    experience: string | number;
    rating: number;
    skills: string[];
  } | null;
  mentorshipStatus: "UNASSIGNED" | "PENDING" | "ACTIVE" | "MENTOR_REJECTED" | "COMPLETED";
  progress: {
    percentage: number;
    completedMilestones: number;
    totalMilestones: number;
    currentStage: string;
  };
  nextMilestone: {
    id: string;
    title: string;
    description: string;
    status: string;
    date: string | null;
  } | null;
  upcomingSession: {
    id: number;
    topic: string;
    date: string;
    duration: number | string;
    meetingLink: string | null;
    mentorName: string;
    mentorCompany: string;
    status: string;
  } | null;
  upcomingSessionsCount: number;
  mockInterviewSummary: {
    completedCount: number;
    averageScore: number;
  } | null;
  interviewInvitation?: {
    id: number;
    title: string;
    type: string;
    role: string;
    date: string;
    duration: string;
    mentor: string;
    company: string;
    status: string;
    preparationInstructions?: string;
  } | null;
  upcomingInterview?: {
    id: number;
    title: string;
    type: string;
    role: string;
    date: string;
    duration: string;
    mentor: string;
    company: string;
    status: string;
    preparationInstructions?: string;
  } | null;
}

export interface StudentProfileData {
  id: number | null;
  userId: number;
  name: string;
  email: string;
  phone: string | null;
  college: string | null;
  department: string | null;
  degree: string | null;
  currentYear: string | null;
  expectedGraduationYear: number | null;
  primaryCareerDomain: string | null;
  secondaryCareerDomain: string | null;
  primaryCareerGoal: string | null;
  skills: string[];
  secondarySkills: string[];
  resumeUrl: string | null;
  linkedinUrl: string | null;
  country: string | null;
  skillLevel: string | null;
  createdAt: string;
}

export interface MentorshipStatusData {
  mentorshipId?: number;
  status: "UNASSIGNED" | "PENDING" | "ACTIVE" | "MENTOR_REJECTED" | "COMPLETED";
  rawStatus?: string;
  startDate?: string | null;
  endDate?: string | null;
  message?: string;
  mentor?: {
    id: number;
    name: string;
    email: string;
    phone: string | null;
    jobTitle: string;
    company: string;
    domain: string;
    secondaryDomain?: string | null;
    experience: string | number;
    rating: number;
    city: string | null;
    country: string | null;
    bio: string | null;
    availability: string | null;
    skills: string[];
  };
}

export interface JourneyMilestone {
  id: string;
  stage?: string;
  title: string;
  description: string;
  status: "Completed" | "In Progress" | "Pending" | "Blocked";
  date: string | null;
  evidence?: string | null;
}

export interface JourneyStage {
  stageId: number;
  stageName: string;
  milestones: JourneyMilestone[];
  completedCount: number;
  totalCount: number;
  isCurrentStage: boolean;
}

export interface JourneyActivityHistory {
  sessions: Array<{
    id: number;
    title: string;
    sessionType: string;
    status: string;
    sessionDate: string;
    duration: number;
    completionNotes?: string | null;
    meetingLink?: string | null;
  }>;
  interviews: Array<{
    id: number;
    interviewDate: string;
    durationMinutes: number;
    reportStatus: string;
    overallScore: number | null;
    domain?: string;
  }>;
  reviews: Array<{
    id: number;
    reviewerName: string;
    reviewDate: string;
    summary: string;
  }>;
}

export interface JourneyData {
  milestones: JourneyMilestone[];
  stages?: JourneyStage[];
  activityHistory?: JourneyActivityHistory;
  completedCount: number;
  totalCount: number;
  progressPercentage: number;
  currentStage: string;
  isCompleted?: boolean;
  nextMilestone: {
    id: string;
    title: string;
    description: string;
    status: string;
    date: string | null;
  } | null;
}

export interface SessionItem {
  id: number;
  topic: string;
  mentor: string;
  company: string;
  date: string;
  duration: string;
  status: "SCHEDULED" | "COMPLETED" | "CANCELLED";
  meetingLink: string | null;
  feedbackSubmitted?: boolean;
}

export interface MockInterviewItem {
  id: number;
  title?: string;
  mentor: string;
  company: string;
  type: string;
  role: string;
  date: string;
  duration: string;
  status: "INVITED" | "ACCEPTED" | "SCHEDULED" | "IN_PROGRESS" | "COMPLETED" | "CANCELLED" | "DECLINED" | string;
  score: number | null;
  technicalScore: number | null;
  communicationScore: number | null;
  problemSolvingScore: number | null;
  confidenceScore?: number | null;
  feedback: string | null;
  meetingLink: string | null;
  preparationInstructions?: string | null;
  isPublished?: boolean;
}

export interface ConversationData {
  id: string;
  studentId: string;
  mentorId: string;
  mentorName: string;
  mentorTitle: string;
  mentorCompany: string;
  lastMessage: string;
  lastAt: string;
  unread: number;
  messages: {
    id: string;
    from: "me" | "them";
    text: string;
    at: string;
    isRead: boolean;
  }[];
}

export interface ResponseTimeData {
  hasData: boolean;
  message?: string;
  averageHours?: number;
  fastPercent?: number;
  delayedPercent?: number;
  totalResponses?: number;
  unit?: string;
}

export interface FeedbackRecord {
  id: number;
  mentorName: string;
  sessionTopic: string;
  rating: number;
  comment: string;
  date: string;
}

// API functions
export async function getStudentDashboard(studentId: string | number): Promise<StudentDashboardData> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/dashboard`);
  if (!res.ok) throw new Error("Failed to load dashboard data");
  return res.json();
}

export async function getStudentProfile(studentId: string | number): Promise<StudentProfileData> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/profile`);
  if (!res.ok) throw new Error("Failed to load profile data");
  return res.json();
}

export async function updateStudentProfile(
  studentId: string | number,
  data: Partial<StudentProfileData>
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/profile`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update profile");
  }
  return res.json();
}

export async function uploadStudentResume(
  studentId: string | number,
  resumeUrl: string
): Promise<{ success: boolean; resumeUrl: string; message: string }> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/resume`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ resumeUrl })
  });
  if (!res.ok) throw new Error("Failed to save resume");
  return res.json();
}

export async function getStudentMentorship(studentId: string | number): Promise<MentorshipStatusData> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/mentorship`);
  if (!res.ok) throw new Error("Failed to load mentorship details");
  return res.json();
}

export async function getStudentJourney(studentId: string | number): Promise<JourneyData> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/journey`);
  if (!res.ok) throw new Error("Failed to load mentorship journey");
  return res.json();
}

export async function getStudentSessions(studentId: string | number): Promise<{ upcoming: SessionItem[]; previous: SessionItem[] }> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/sessions`);
  if (!res.ok) throw new Error("Failed to load sessions");
  return res.json();
}

export async function bookStudentSession(
  studentId: string | number,
  payload: { topic: string; sessionDate: string; duration?: number; meetingLink?: string }
): Promise<{ success: boolean; sessionId: number; message: string }> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/sessions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to schedule session");
  }
  return res.json();
}

export async function getStudentMockInterviews(studentId: string | number): Promise<{
  upcoming: MockInterviewItem[];
  previous: MockInterviewItem[];
  averageScore: number | null;
}> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/mock-interviews`);
  if (!res.ok) throw new Error("Failed to load mock interviews");
  return res.json();
}

export async function bookStudentMockInterview(
  studentId: string | number,
  payload: { type: string; role: string; date: string; time?: string; duration?: string }
): Promise<{ success: boolean; interviewId: number; message: string }> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/mock-interviews`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to book mock interview");
  }
  return res.json();
}

export async function getStudentMessages(studentId: string | number): Promise<ConversationData[]> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/messages`);
  if (!res.ok) throw new Error("Failed to load messages");
  return res.json();
}

export async function sendStudentMessage(
  studentId: string | number,
  text: string
): Promise<{ id: number; from: string; text: string; at: string; isRead: boolean }> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/messages`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ text })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to send message");
  }
  return res.json();
}

export async function getStudentResponseTime(studentId: string | number): Promise<ResponseTimeData> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/response-time`);
  if (!res.ok) throw new Error("Failed to load response time data");
  return res.json();
}

export async function getStudentFeedback(studentId: string | number): Promise<FeedbackRecord[]> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/feedback`);
  if (!res.ok) throw new Error("Failed to load feedback");
  return res.json();
}

export async function submitStudentFeedback(
  studentId: string | number,
  payload: { sessionId?: number | null; rating: number; comment?: string }
): Promise<{ success: boolean; feedbackId: number; message: string }> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/feedback`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to submit feedback");
  }
  return res.json();
}

export async function getStudentResources(studentId: string | number): Promise<any[]> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/resources`);
  if (!res.ok) return [];
  return res.json();
}

export async function updateStudentSettings(
  studentId: string | number,
  payload: { email?: string; currentPassword?: string; newPassword?: string }
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${API_BASE_URL}/student/${studentId}/settings`, {
    method: "PUT",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update settings");
  }
  return res.json();
}
