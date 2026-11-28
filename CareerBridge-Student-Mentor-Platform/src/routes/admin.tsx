import { createFileRoute, Outlet, useRouterState, useNavigate } from "@tanstack/react-router";
import { useEffect } from "react";
import { AppShell } from "@/components/layouts/AppShell";
import { adminNav } from "@/components/layouts/navConfig";
import { useAuth, roleHome } from "@/hooks/useAuth";
import { Loader2 } from "lucide-react";
import { toast } from "sonner";
import type { Role } from "@/data/mockData";

export const Route = createFileRoute("/admin")({ component: AdminLayout });

function AdminLayout() {
  const { user, ready } = useAuth();
  const routerState = useRouterState();
  const navigate = useNavigate();
  const pathname = routerState.location.pathname;

  const isLoginPage = pathname === "/admin/login";

  useEffect(() => {
    if (!ready || isLoginPage) return;

    if (!user) {
      toast.error("Please sign in to access the Admin Console.");
      navigate({ to: "/admin/login" });
      return;
    }

    if (user.role.toLowerCase() !== "admin") {
      toast.error("Access denied. This console is for administrators only.");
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

  if (!user || user.role.toLowerCase() !== "admin") {
    return null;
  }

  return (
    <AppShell nav={adminNav} title="Admin Console" roleLabel="Admin" userName={user.name}>
      <Outlet />
    </AppShell>
  );
}
