import { apiGet, apiPost } from "./apiClient";
import { sessions, type Session } from "@/data/mockData";

export const fetchSessions = () => apiGet<Session[]>("/sessions", sessions);
export const bookSession = (payload: Partial<Session>) =>
  apiPost<{ id: string }, Partial<Session>>("/sessions", payload, { id: `se-${Date.now()}` });
