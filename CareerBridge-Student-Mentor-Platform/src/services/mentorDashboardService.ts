const BASE_URL = "http://localhost:8081";

export interface MentorInfo {
  id: number;
  userId: number;
  name: string;
  email: string;
  jobTitle?: string;
  company?: string;
  primaryDomain?: string;
  experience?: string;
  availability?: string;
}

export interface MentorCapacity {
  current: number;
  maximum: number | null;
  isConfigured: boolean;
}

export interface MentorRating {
  average: number | null;
  count: number;
  hasRatings: boolean;
}

export interface MentorStudent {
  mentorship_id: number;
  student_id: number;
  student_name: string;
  student_email: string;
  phone?: string;
  college?: string;
  degree?: string;
  department?: string;
  year?: string;
  domain?: string;
  careerGoal?: string;
  skills?: string[];
  status: string;
  start_date?: string;
}

export interface PendingRequest {
  mentorship_id: number;
  student_id: number;
  student_name: string;
  student_email: string;
  college?: string;
  degree?: string;
  department?: string;
  year?: string;
  domain?: string;
  careerGoal?: string;
  skills?: string[];
  status: string;
  request_date?: string;
  match_score?: number;
}

export interface MentorUpcomingSession {
  id: number;
  topic: string;
  session_date: string;
  duration: number;
  meeting_link?: string;
  status: string;
  student_name: string;
  student_goal?: string;
}

export interface MentorInterview {
  id: number;
  title?: string;
  student_id: number;
  mentor_id: number;
  interview_type: string;
  target_role: string;
  scheduled_date: string;
  duration_minutes: number;
  status: string;
  score?: number;
  technical_score?: number;
  communication_score?: number;
  problem_solving_score?: number;
  confidence_score?: number;
  feedback?: string;
  meeting_link?: string;
  student_name: string;
  student_email?: string;
  primary_career_goal?: string;
  primary_career_domain?: string;
  college?: string;
  is_published?: boolean | number;
  preparation_instructions?: string;
}

export interface MentorMessageItem {
  id: number;
  student_id: number;
  mentor_id: number;
  sender_type: 'STUDENT' | 'MENTOR';
  sender_id: number;
  message: string;
  is_read: boolean;
  created_at: string;
  student_name?: string;
}

export interface MentorDashboardData {
  mentor: MentorInfo;
  activeMentees: number;
  capacity: MentorCapacity;
  pendingRequests: number;
  rating: MentorRating;
  pendingReviews: number;
  unreadMessages: number;
  activeStudents: MentorStudent[];
  pendingRequestsList: PendingRequest[];
  upcomingSessions: MentorUpcomingSession[];
}

export async function fetchMentorDashboard(mentorId: string | number): Promise<MentorDashboardData> {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/dashboard`);
  if (!res.ok) {
    throw new Error(`Failed to load mentor dashboard: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchMentorRequests(mentorId: string | number): Promise<PendingRequest[]> {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/requests`);
  if (!res.ok) {
    throw new Error(`Failed to load mentor requests: ${res.statusText}`);
  }
  return res.json();
}

export async function respondToMentorRequest(
  requestId: number,
  action: 'ACCEPT' | 'REJECT',
  mentorId?: string | number
): Promise<{ success: boolean; status: string; message: string }> {
  const res = await fetch(`${BASE_URL}/api/mentor/requests/${requestId}/respond`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ action, mentorId })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || `Failed to respond to request`);
  }
  return res.json();
}

export async function fetchMentorStudents(mentorId: string | number): Promise<MentorStudent[]> {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/students`);
  if (!res.ok) {
    throw new Error(`Failed to load mentor students: ${res.statusText}`);
  }
  return res.json();
}

export async function fetchMentorSessions(mentorId: string | number): Promise<any[]> {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/sessions`);
  if (!res.ok) {
    throw new Error(`Failed to load mentor sessions: ${res.statusText}`);
  }
  return res.json();
}

export async function createMentorSession(
  mentorId: string | number,
  data: { mentorship_id: number; topic: string; session_date: string; duration?: number; meeting_link?: string }
): Promise<any> {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/sessions`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to create session');
  }
  return res.json();
}

export async function fetchMentorInterviews(mentorId: string | number): Promise<MentorInterview[]> {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/interviews`);
  if (!res.ok) {
    throw new Error(`Failed to load mentor interviews: ${res.statusText}`);
  }
  return res.json();
}

export async function evaluateMentorInterview(
  interviewId: number,
  data: {
    mentorId?: string | number;
    score: number;
    technical_score: number;
    communication_score: number;
    problem_solving_score: number;
    feedback: string;
  }
): Promise<any> {
  const res = await fetch(`${BASE_URL}/api/mentor/interviews/${interviewId}/evaluate`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify(data)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to publish evaluation');
  }
  return res.json();
}

export async function fetchMentorMessages(
  mentorId: string | number
): Promise<{ mentees: any[]; messages: MentorMessageItem[] }> {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/messages`);
  if (!res.ok) {
    throw new Error(`Failed to load mentor messages: ${res.statusText}`);
  }
  return res.json();
}

export async function sendMentorMessage(
  mentorId: string | number,
  studentId: number,
  message: string
): Promise<any> {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/messages`, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json' },
    body: JSON.stringify({ student_id: studentId, message })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || 'Failed to send message');
  }
  return res.json();
}
