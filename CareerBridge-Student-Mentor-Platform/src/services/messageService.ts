import { apiGet, apiPost } from "./apiClient";
import { conversations, type Conversation } from "@/data/mockData";

export const fetchConversations = () => apiGet<Conversation[]>("/conversations", conversations);
export const sendMessage = (conversationId: string, text: string) =>
  apiPost<{ id: string }, { text: string }>(`/conversations/${conversationId}/messages`, { text }, { id: `cm-${Date.now()}` });
