import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/student/dashboard")({
  head: () => ({
    meta: [
      { title: "Student Dashboard — CareerBridge" },
      { name: "description", content: "Your personalized mentorship journey and progress." },
    ],
  }),
  component: () => <Navigate to="/student" replace />,
});
