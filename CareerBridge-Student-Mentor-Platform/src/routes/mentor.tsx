import { createFileRoute, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { mentorNav } from "@/components/layouts/navConfig";
import { useAuth, roleHome } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Role } from "@/data/mockData";

export const Route = createFileRoute("/mentor")({ component: MentorLayout });

function MentorLayout() {
  const { user, ready } = useAuth();
  const routerState = useRouterState();
  const navigate = useNavigate();
  const pathname = routerState.location.pathname;

  const isLoginPage = pathname === "/mentor/login";

  useEffect(() => {
    if (!ready || isLoginPage) return;

    if (!user) {
      toast.error("Please sign in to access the Mentor Workspace.");
      navigate({ to: "/mentor/login" });
      return;
    }

    if (user.role.toLowerCase() !== "mentor") {
      toast.error("Access denied. This workspace is for mentors only.");
      const dest = roleHome[user.role.toLowerCase() as Role] || "/";
      navigate({ to: dest });
    }
  }, [user, ready, pathname, isLoginPage, navigate]);

  if (isLoginPage) {
    return <Outlet />;
  }

  if (!ready) {
    return (
      <div className="flex h-screen w-screen items-center justify-center bg-slate-50">
        <Loader2 className="size-8 animate-spin text-primary" />
      </div>
    );
  }

  if (!user || user.role.toLowerCase() !== "mentor") {
    return null;
  }

  return (
    <AppShell nav={mentorNav} title="Mentor Workspace" roleLabel="Mentor" userName={user.name}>
      <Outlet />
    </AppShell>
  );
}
