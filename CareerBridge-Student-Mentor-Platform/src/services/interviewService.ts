import { apiGet, apiPost } from "./apiClient";
import { interviews, type Interview } from "@/data/mockData";

export const fetchInterviews = () => apiGet<Interview[]>("/interviews", interviews);
export const bookInterview = (payload: Partial<Interview>) =>
  apiPost<{ id: string }, Partial<Interview>>("/interviews", payload, { id: `i-${Date.now()}` });

/** WebRTC placeholder — real signalling will be wired to the Spring Boot server later. */
export const getInterviewRoomToken = (interviewId: string) =>
  apiPost<{ token: string; room: string }, { interviewId: string }>(
    "/interviews/room-token",
    { interviewId },
    { token: "mock-token", room: `room-${interviewId}` },
  );
