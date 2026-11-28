import { createFileRoute } from "@tanstack/react-router";
import { LiveInterviewRoom } from "@/components/interview/LiveInterviewRoom";

export const Route = createFileRoute("/student/interviews/live")({
  validateSearch: (search: Record<string, unknown>): { interviewId?: number } => ({
    interviewId: search.interviewId ? Number(search.interviewId) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Live Mock Interview Room — CareerBridge" },
      {
        name: "description",
        content: "Live mock interview room with camera, microphone, real-time speech-to-text transcription, and chat controls.",
      },
      {
        property: "og:title",
        content: "Live Mock Interview Room — CareerBridge",
      },
      {
        property: "og:description",
        content: "Your live mock interview session with speech-to-text recording.",
      },
    ],
  }),
  component: StudentLiveInterviewPage,
});

function StudentLiveInterviewPage() {
  const search = Route.useSearch();
  return <LiveInterviewRoom role="STUDENT" interviewId={search.interviewId} />;
}

export default StudentLiveInterviewPage;
