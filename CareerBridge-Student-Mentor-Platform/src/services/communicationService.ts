const BASE_URL = "http://localhost:8081";

export interface MessagePayload {
  student_id: number;
  mentor_id: number;
  sender_type: 'STUDENT' | 'MENTOR';
  sender_id?: number | undefined;
  message: string;
  reply_to_id?: number | null | undefined;
}

export interface SessionSchedulePayload {
  mentorship_id: number;
  topic: string;
  agenda?: string | undefined;
  session_type?: string | undefined;
  session_date: string;
  duration?: number | undefined;
  meeting_link: string;
  prep_notes?: string | undefined;
  proposed_by_role: 'STUDENT' | 'MENTOR';
  proposed_by_id?: number | undefined;
}

export interface MockInterviewInvitePayload {
  student_id: number;
  title?: string | undefined;
  interview_type: string;
  target_role: string;
  scheduled_date: string;
  duration_minutes?: number | undefined;
  preparation_instructions?: string | undefined;
}

export interface TranscriptUtterance {
  speaker_role: 'STUDENT' | 'MENTOR';
  speaker_name: string;
  text: string;
  timestamp_seconds: number;
  confidence?: number | undefined;
}

export interface ActionItem {
  id: number;
  mentorship_id: number;
  student_id: number;
  mentor_id: number;
  session_id?: number | null;
  interview_id?: number | null;
  title: string;
  description?: string | null;
  created_by_role: 'STUDENT' | 'MENTOR';
  created_by_id: number;
  creator_name?: string;
  assigned_to_role: 'STUDENT' | 'MENTOR';
  due_date?: string | null;
  status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED';
  created_at: string;
}

// ----------------------------------------------------
// Google Meet URL validation on frontend
// ----------------------------------------------------
export function validateGoogleMeetUrlFrontend(urlStr: string): { isValid: boolean; error?: string } {
  if (!urlStr || typeof urlStr !== 'string') {
    return { isValid: false, error: 'Google Meet link is required.' };
  }
  const trimmed = urlStr.trim();
  if (/^(javascript|data|vbscript|file):/i.test(trimmed)) {
    return { isValid: false, error: 'Unsafe URL scheme detected.' };
  }
  let parsed: URL;
  try {
    parsed = new URL(trimmed);
  } catch {
    return { isValid: false, error: 'Malformed URL. Must begin with https://' };
  }
  if (parsed.protocol !== 'https:') {
    return { isValid: false, error: 'Must use secure https:// protocol.' };
  }
  if (parsed.hostname.toLowerCase() !== 'meet.google.com') {
    return { isValid: false, error: 'Must be on meet.google.com domain (e.g. https://meet.google.com/abc-defg-hij).' };
  }
  const pathname = parsed.pathname.replace(/^\/+|\/+$/g, '');
  if (!pathname) {
    return { isValid: false, error: 'Meeting code is missing.' };
  }
  const meetCodeRegex = /^([a-z]{3}-[a-z]{4}-[a-z]{3}|[a-zA-Z0-9_-]{5,30}|lookup\/[a-zA-Z0-9_-]+)$/i;
  if (!meetCodeRegex.test(pathname)) {
    return { isValid: false, error: 'Invalid Google Meet format. Expected pattern: https://meet.google.com/abc-defg-hij' };
  }
  return { isValid: true };
}

// ----------------------------------------------------
// MESSAGING API
// ----------------------------------------------------
export async function sendUnifiedMessage(payload: MessagePayload) {
  const res = await fetch(`${BASE_URL}/api/messages/send`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to send message");
  }
  return res.json();
}

export async function markConversationRead(studentId: number, mentorId: number, readerRole: 'STUDENT' | 'MENTOR') {
  const res = await fetch(`${BASE_URL}/api/messages/mark-read`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ student_id: studentId, mentor_id: mentorId, reader_role: readerRole })
  });
  return res.json();
}

// ----------------------------------------------------
// SESSIONS API
// ----------------------------------------------------
export async function scheduleSessionProposal(payload: SessionSchedulePayload) {
  const res = await fetch(`${BASE_URL}/api/sessions/schedule`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to schedule session");
  }
  return res.json();
}

export async function respondToSessionProposal(sessionId: number, action: 'CONFIRM' | 'DECLINE', userId?: number, note?: string) {
  const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}/respond`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, userId, note })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to respond to session proposal");
  }
  return res.json();
}

export async function rescheduleSession(sessionId: number, newDate: string, reason: string, userId?: number, userRole?: string) {
  const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}/reschedule`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ new_date: newDate, reason, userId, userRole })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to reschedule session");
  }
  return res.json();
}

export async function cancelSession(sessionId: number, reason: string, userId?: number, userRole?: string) {
  const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}/cancel`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ reason, userId, userRole })
  });
  if (!res.ok) {
    const errorData = await res.json().catch(() => ({}));
    throw new Error(errorData.message || "Failed to cancel session");
  }
  return res.json();
}

export async function getSessionHistory(sessionId: number) {
  const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}/history`);
  if (!res.ok) throw new Error("Failed to load session history");
  return res.json();
}

// ----------------------------------------------------
// MOCK INTERVIEWS API
// ----------------------------------------------------
export async function inviteStudentToMockInterview(mentorId: string | number, payload: MockInterviewInvitePayload) {
  const res = await fetch(`${BASE_URL}/api/mentor/${mentorId}/interviews/invite`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to send mock interview invitation");
  }
  return res.json();
}

export async function respondToMockInterview(interviewId: number, action: 'ACCEPT' | 'DECLINE', userId?: number) {
  const res = await fetch(`${BASE_URL}/api/interviews/${interviewId}/respond`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ action, userId })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to update interview invitation");
  }
  return res.json();
}

export async function getInterviewDetails(interviewId: number, userId?: number) {
  const res = await fetch(`${BASE_URL}/api/interviews/${interviewId}`, {
    headers: userId ? { "x-user-id": String(userId) } : {}
  });
  if (!res.ok) throw new Error("Failed to load interview details");
  return res.json();
}

export async function saveInterviewTranscripts(interviewId: number, utterances: TranscriptUtterance[]) {
  const res = await fetch(`${BASE_URL}/api/interviews/${interviewId}/transcript`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ utterances })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to save transcript");
  }
  return res.json();
}

export async function getInterviewTranscripts(interviewId: number) {
  const res = await fetch(`${BASE_URL}/api/interviews/${interviewId}/transcript`);
  if (!res.ok) throw new Error("Failed to load interview transcript");
  return res.json();
}

export async function getInterviewReport(interviewId: number) {
  const res = await fetch(`${BASE_URL}/api/interviews/${interviewId}/report`);
  if (!res.ok) throw new Error("Failed to load interview report");
  return res.json();
}

export async function submitMentorInterviewReview(interviewId: number, payload: {
  mentorId?: string | number | undefined;
  score?: number | undefined;
  technical_score: number;
  communication_score: number;
  problem_solving_score: number;
  confidence_score: number;
  feedback: string;
  action_items?: Array<{ title: string; description?: string | undefined; due_date?: string | undefined }> | undefined;
}) {
  const res = await fetch(`${BASE_URL}/api/interviews/${interviewId}/mentor-review`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to publish interview review");
  }
  return res.json();
}

// ----------------------------------------------------
// ACTION TRACKER API
// ----------------------------------------------------
export async function getMentorshipActions(params: { student_id?: number | undefined; mentor_id?: number | undefined; mentorship_id?: number | undefined }) {
  const query = new URLSearchParams();
  if (params.student_id) query.append("student_id", String(params.student_id));
  if (params.mentor_id) query.append("mentor_id", String(params.mentor_id));
  if (params.mentorship_id) query.append("mentorship_id", String(params.mentorship_id));

  const res = await fetch(`${BASE_URL}/api/mentorship-actions?${query.toString()}`);
  if (!res.ok) throw new Error("Failed to load action items");
  return res.json() as Promise<ActionItem[]>;
}

export async function createMentorshipAction(payload: {
  mentorship_id: number;
  student_id: number;
  mentor_id: number;
  session_id?: number | null | undefined;
  interview_id?: number | null | undefined;
  title: string;
  description?: string | undefined;
  created_by_role: 'STUDENT' | 'MENTOR';
  created_by_id: number;
  assigned_to_role?: 'STUDENT' | 'MENTOR' | undefined;
  due_date?: string | undefined;
}) {
  const res = await fetch(`${BASE_URL}/api/mentorship-actions`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify(payload)
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to create action item");
  }
  return res.json();
}

export async function updateActionItemStatus(actionId: number, status: 'TODO' | 'IN_PROGRESS' | 'COMPLETED') {
  const res = await fetch(`${BASE_URL}/api/mentorship-actions/${actionId}/status`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ status })
  });
  if (!res.ok) throw new Error("Failed to update action status");
  return res.json();
}

export async function deleteActionItem(actionId: number) {
  const res = await fetch(`${BASE_URL}/api/mentorship-actions/${actionId}`, {
    method: "DELETE"
  });
  if (!res.ok) throw new Error("Failed to delete action item");
  return res.json();
}

export async function completeSession(
  sessionId: number,
  notes?: string,
  userId?: number,
  userRole: string = "MENTOR"
): Promise<{ success: boolean; message: string }> {
  const res = await fetch(`${BASE_URL}/api/sessions/${sessionId}/complete`, {
    method: "PATCH",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ notes, user_id: userId, user_role: userRole })
  });
  if (!res.ok) {
    const err = await res.json().catch(() => ({}));
    throw new Error(err.message || "Failed to mark session as completed");
  }
  return res.json();
}

