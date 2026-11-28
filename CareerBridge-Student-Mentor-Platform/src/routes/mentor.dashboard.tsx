import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/mentor/dashboard")({
  head: () => ({
    meta: [
      { title: "Mentor Dashboard — CareerBridge" },
      { name: "description", content: "Your mentoring workload and students." },
    ],
  }),
  component: () => <Navigate to="/mentor" replace />,
});
