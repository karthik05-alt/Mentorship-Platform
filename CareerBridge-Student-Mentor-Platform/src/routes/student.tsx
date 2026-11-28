import { createFileRoute, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { studentNav } from "@/components/layouts/navConfig";
import { useAuth, roleHome } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Role } from "@/data/mockData";

export const Route = createFileRoute("/student")({ component: StudentLayout });

function StudentLayout() {
  const { user, ready } = useAuth();
  const routerState = useRouterState();
  const navigate = useNavigate();
  const pathname = routerState.location.pathname;

  const isLoginPage = pathname === "/student/login";

  useEffect(() => {
    if (!ready || isLoginPage) return;

    if (!user) {
      toast.error("Please sign in to access the Student Workspace.");
      navigate({ to: "/student/login" });
      return;
    }

    if (user.role.toLowerCase() !== "student") {
      toast.error("Access denied. This workspace is for students only.");
      const dest = roleHome[user.role.toLowerCase() as Role] || "/";
      navigate({ to: dest });
    }
  }, [user, ready, pathname, isLoginPage, navigate]);

  // If on login route, render standalone login without AppShell
  if (isLoginPage) {
    return <Outlet />;
  }

  // Loading state while auth state is restoring
  if (!ready) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  // Not authenticated or wrong role
  if (!user || user.role.toLowerCase() !== "student") {
    return null;
  }

  return (
    <AppShell nav={studentNav} title="Student Workspace" roleLabel="Student" userName={user.name}>
      <Outlet />
    </AppShell>
  );
}
