import { createFileRoute, Navigate } from "@tanstack/react-router";

export const Route = createFileRoute("/admin/dashboard")({
  head: () => ({
    meta: [
      { title: "Admin Dashboard — CareerBridge" },
      { name: "description", content: "Program-wide analytics and management console." },
    ],
  }),
  component: () => <Navigate to="/admin" replace />,
});
