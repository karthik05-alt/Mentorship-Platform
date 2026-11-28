import { createFileRoute } from "@tanstack/react-router";
import { AdminLoginPage } from "./admin.login";

export const Route = createFileRoute("/login")({
  head: () => ({
    meta: [
      { title: "Admin Login — CareerBridge" },
      { name: "description", content: "Sign in with your administrator credentials." },
      { property: "og:title", content: "Admin Login — CareerBridge" },
      { property: "og:description", content: "Sign in with your administrator credentials." },
    ],
  }),
  component: AdminLoginPage,
});

export default AdminLoginPage;
