import { apiGet, apiPost, apiDelete } from "./apiClient";
import { students, milestones, type Student, type Milestone } from "@/data/mockData";

export interface MentorChangeRequest {
  id: number;
  studentId: number;
  currentMentorId: number | null;
  currentMentorName?: string;
  studentName?: string;
  studentEmail?: string;
  reasonCategory: string;
  studentExplanation: string;
  status: 'PENDING' | 'UNDER_REVIEW' | 'APPROVED' | 'REJECTED' | 'COMPLETED';
  adminRemarks: string | null;
  newMentorId: number | null;
  newMentorName?: string;
  requestedTimestamp: string;
  reviewedTimestamp: string | null;
  reviewedByAdminId: number | null;
}

export const fetchStudents = () => apiGet<Student[]>("/students", students);

export const fetchJourney = (studentId: string) => 
  apiGet<any>(`/students/${studentId}/journey`);

export const requestMentorChange = (studentId: string, reasonCategory: string, studentExplanation: string) =>
  apiPost<{ success: boolean; message: string; requestId: number }, { reasonCategory: string; studentExplanation: string }>(
    `/students/${studentId}/mentor-change`,
    { reasonCategory, studentExplanation }
  );

export const fetchMentorChangeRequest = (studentId: string) =>
  apiGet<{ success: boolean; hasActiveRequest: boolean; request: MentorChangeRequest | null }>(
    `/student/${studentId}/mentor-change`
  );

export const deleteStudentProfile = async (studentId: string | number) => {
  const dbId = String(studentId).replace(/[^0-9]/g, '');
  return apiDelete<{ success: boolean; message: string }>(`/student-profiles/${dbId}`, {
    "x-user-role": "ADMIN",
  });
};

