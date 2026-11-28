import { useEffect, useState, useCallback, type ReactNode } from "react";
import { Link, useRouterState, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import {
  Bell,
  Search,
  Menu,
  LogOut,
  GraduationCap,
  ChevronDown,
  type LucideIcon,
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import {
  Sheet,
  SheetContent,
  SheetTitle,
  SheetTrigger,
} from "@/components/ui/sheet";
import {
  Avatar,
  AvatarFallback,
} from "@/components/ui/avatar";
import { Badge } from "@/components/ui/badge";
import {
  DropdownMenu,
  DropdownMenuContent,
  DropdownMenuItem,
  DropdownMenuLabel,
  DropdownMenuSeparator,
  DropdownMenuTrigger,
} from "@/components/ui/dropdown-menu";
import {
  Popover,
  PopoverContent,
  PopoverTrigger,
} from "@/components/ui/popover";
import { cn } from "@/lib/utils";
import { initials } from "@/utils/format";
import { getMentor } from "@/data/mockData";
import { toast } from "sonner";

export interface NavItem {
  label: string;
  to: string;
  icon: LucideIcon;
}

interface Props {
  nav: NavItem[];
  title: string;
  roleLabel: string;
  userName: string;
  children: ReactNode;
}

export function AppShell({
  nav,
  title,
  roleLabel,
  userName,
  children,
}: Props) {
  const [mobileOpen, setMobileOpen] = useState(false);
  const [query, setQuery] = useState("");
  const [selectedMentorId, setSelectedMentorId] =
    useState("m1");

  const navigate = useNavigate();

  const pathname = useRouterState({
    select: (s) => s.location.pathname,
  });

  // Load selected mentor from Recommendations
  useEffect(() => {
    const loadSelectedMentor = () => {
      const saved = localStorage.getItem(
        "careerbridge.selectedMentor",
      );

      if (!saved) {
        setSelectedMentorId("m1");
        return;
      }

      try {
        const data = JSON.parse(saved);

        if (data.mentorId) {
          setSelectedMentorId(data.mentorId);
        }
      } catch (error) {
        console.error(
          "Failed to load selected mentor:",
          error,
        );
      }
    };

    loadSelectedMentor();

    // Update if selected mentor changes in another page/tab
    window.addEventListener(
      "storage",
      loadSelectedMentor,
    );

    return () => {
      window.removeEventListener(
        "storage",
        loadSelectedMentor,
      );
    };
  }, []);

  const selectedMentor =
    getMentor(selectedMentorId) ?? getMentor("m1");

  const mentorName =
    selectedMentor?.name ?? "your mentor";

  const { user } = useAuth();
  const [notifications, setNotifications] = useState<
    Array<{ id: number; type: string; title: string; message: string; is_read: number; created_at: string }>
  >([]);

  const fetchNotifications = useCallback(async () => {
    if (!user?.id) return;
    try {
      const res = await fetch(`http://localhost:8081/api/notifications?userId=${user.id}`, {
        headers: { "x-user-id": String(user.id) }
      });
      if (res.ok) {
        const data = await res.json();
        setNotifications(Array.isArray(data) ? data : []);
      }
    } catch {
      // ignore
    }
  }, [user?.id]);

  useEffect(() => {
    fetchNotifications();
    const interval = setInterval(fetchNotifications, 10000);
    return () => clearInterval(interval);
  }, [fetchNotifications]);

  const handleMarkAsRead = async (id: number) => {
    try {
      await fetch(`http://localhost:8081/api/notifications/${id}/read`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json", "x-user-id": String(user?.id) },
        body: JSON.stringify({ userId: user?.id })
      });
      setNotifications(prev => prev.map(n => n.id === id ? { ...n, is_read: 1 } : n));
    } catch {}
  };

  const handleMarkAllRead = async () => {
    if (!user?.id) return;
    try {
      await fetch("http://localhost:8081/api/notifications/mark-all-read", {
        method: "POST",
        headers: { "Content-Type": "application/json", "x-user-id": String(user.id) },
        body: JSON.stringify({ userId: user.id })
      });
      setNotifications(prev => prev.map(n => ({ ...n, is_read: 1 })));
      toast.success("All notifications marked as read");
    } catch {}
  };

  const unreadCount = notifications.filter(n => !n.is_read).length;

  const SidebarBody = (
    <div className="flex h-full flex-col gap-1 p-4">
      <Link
        to="/"
        className="mb-6 flex items-center px-2 py-1"
      >
        <img
          src="/logo.png"
          alt="CareerBridge"
          className="h-10 w-auto max-w-[190px] object-contain"
        />
      </Link>

      <p className="px-3 pb-2 text-[11px] font-semibold uppercase tracking-widest text-muted-foreground">
        {roleLabel}
      </p>

      <nav className="flex flex-1 flex-col gap-1 overflow-y-auto">
        {nav.map((item) => {
          const active =
            pathname === item.to ||
            (item.to !== "/" &&
              pathname.startsWith(`${item.to}/`));

          return (
            <Link
              key={item.to}
              to={item.to}
              onClick={() => setMobileOpen(false)}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2 text-sm font-medium transition-colors",
                active
                  ? "bg-sidebar-accent text-sidebar-accent-foreground"
                  : "text-muted-foreground hover:bg-muted hover:text-foreground",
              )}
            >
              <item.icon className="size-4 shrink-0" />
              {item.label}
            </Link>
          );
        })}
      </nav>

      <div className="mt-4 rounded-xl border border-border bg-muted/60 p-3">
        <p className="text-xs font-semibold">
          Program status
        </p>

        <p className="mt-1 text-xs text-muted-foreground">
          Cohort Spring 2026 · Week 8 of 12
        </p>
      </div>
    </div>
  );

  return (
    <div className="flex min-h-screen bg-background">
      {/* Desktop Sidebar */}
      <aside className="sticky top-0 hidden h-screen w-64 shrink-0 border-r border-sidebar-border bg-sidebar lg:block">
        {SidebarBody}
      </aside>

      <div className="flex min-w-0 flex-1 flex-col">
        {/* Header */}
        <header className="sticky top-0 z-30 flex h-16 items-center gap-3 border-b border-border bg-background/85 px-4 backdrop-blur md:px-6">
          {/* Mobile Menu */}
          <Sheet
            open={mobileOpen}
            onOpenChange={setMobileOpen}
          >
            <SheetTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="lg:hidden"
                aria-label="Open navigation"
              >
                <Menu className="size-5" />
              </Button>
            </SheetTrigger>

            <SheetContent
              side="left"
              className="w-72 p-0"
            >
              <SheetTitle className="sr-only">
                Navigation
              </SheetTitle>

              {SidebarBody}
            </SheetContent>
          </Sheet>

          {/* Mobile Brand Logo */}
          <Link to="/" className="flex items-center lg:hidden">
            <img
              src="/logo.png"
              alt="CareerBridge"
              className="h-8 w-auto object-contain"
            />
          </Link>

          <h1 className="hidden text-sm font-semibold md:block">
            {title}
          </h1>

          {/* Search */}
          <form
            className="relative ml-auto w-full max-w-sm"
            onSubmit={(e) => {
              e.preventDefault();

              if (query.trim()) {
                toast.success(
                  `Searching for "${query.trim()}"`,
                );
              }
            }}
          >
            <Search className="pointer-events-none absolute left-3 top-1/2 size-4 -translate-y-1/2 text-muted-foreground" />

            <Input
              value={query}
              onChange={(e) =>
                setQuery(e.target.value)
              }
              placeholder="Search mentors, sessions, resources…"
              className="pl-9"
            />
          </form>

          {/* Notifications */}
          <Popover>
            <PopoverTrigger asChild>
              <Button
                variant="ghost"
                size="icon"
                className="relative"
                aria-label="Notifications"
              >
                <Bell className="size-5" />

                {unreadCount > 0 && (
                  <span className="absolute right-1 top-1 flex h-4 w-4 items-center justify-center rounded-full bg-red-500 text-[10px] font-bold text-white">
                    {unreadCount > 9 ? "9+" : unreadCount}
                  </span>
                )}
              </Button>
            </PopoverTrigger>

            <PopoverContent
              align="end"
              className="w-80 p-0 shadow-lg"
            >
              <div className="flex items-center justify-between border-b border-border px-4 py-3 text-sm font-semibold">
                <span>Notifications</span>
                {unreadCount > 0 && (
                  <Badge variant="secondary" className="text-xs">
                    {unreadCount} unread
                  </Badge>
                )}
              </div>

              <div className="max-h-80 overflow-y-auto">
                {notifications.length === 0 ? (
                  <div className="py-8 text-center text-xs text-muted-foreground">
                    No notifications yet
                  </div>
                ) : (
                  <ul className="divide-y divide-border">
                    {notifications.map((n) => (
                      <li
                        key={n.id}
                        onClick={() => handleMarkAsRead(n.id)}
                        className={cn(
                          "cursor-pointer px-4 py-3 transition-colors hover:bg-muted/60",
                          !n.is_read ? "bg-primary/5 font-medium" : "opacity-75"
                        )}
                      >
                        <div className="flex items-start justify-between gap-2">
                          <p className="text-sm font-semibold text-foreground">
                            {n.title}
                          </p>
                          {!n.is_read && (
                            <span className="size-2 mt-1 rounded-full bg-primary shrink-0" />
                          )}
                        </div>

                        <p className="mt-1 text-xs text-muted-foreground leading-relaxed">
                          {n.message}
                        </p>

                        {n.created_at && (
                          <p className="mt-1.5 text-[10px] text-muted-foreground/70">
                            {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })} · {new Date(n.created_at).toLocaleDateString()}
                          </p>
                        )}
                      </li>
                    ))}
                  </ul>
                )}
              </div>

              {notifications.length > 0 && (
                <div className="border-t border-border p-2">
                  <Button
                    variant="ghost"
                    size="sm"
                    className="w-full text-xs"
                    onClick={handleMarkAllRead}
                  >
                    Mark all as read
                  </Button>
                </div>
              )}
            </PopoverContent>
          </Popover>

          {/* User Menu */}
          <DropdownMenu>
            <DropdownMenuTrigger asChild>
              <Button
                variant="ghost"
                className="gap-2 px-2"
              >
                <Avatar className="size-7">
                  <AvatarFallback className="bg-accent text-xs text-accent-foreground">
                    {initials(userName)}
                  </AvatarFallback>
                </Avatar>

                <span className="hidden text-sm font-medium sm:block">
                  {userName}
                </span>

                <ChevronDown className="size-4 text-muted-foreground" />
              </Button>
            </DropdownMenuTrigger>

            <DropdownMenuContent
              align="end"
              className="w-56"
            >
              <DropdownMenuLabel>
                <span className="block text-sm">
                  {userName}
                </span>

                <Badge
                  variant="secondary"
                  className="mt-1"
                >
                  {roleLabel}
                </Badge>
              </DropdownMenuLabel>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={() =>
                  navigate({
                    to:
                      nav[1]?.to ??
                      nav[0]!.to,
                  })
                }
              >
                Profile
              </DropdownMenuItem>

              <DropdownMenuItem
                onSelect={() =>
                  toast.info(
                    "Preferences saved locally in this demo",
                  )
                }
              >
                Preferences
              </DropdownMenuItem>

              <DropdownMenuSeparator />

              <DropdownMenuItem
                onSelect={() => {
                  window.localStorage.removeItem(
                    "careerbridge.session",
                  );

                  toast.success("Signed out");

                  navigate({ to: "/" });
                }}
              >
                <LogOut className="mr-2 size-4" />
                Sign out
              </DropdownMenuItem>
            </DropdownMenuContent>
          </DropdownMenu>
        </header>

        {/* Page Content */}
        <main className="mx-auto w-full max-w-7xl flex-1 px-4 py-6 md:px-6 md:py-8">
          {children}
        </main>
      </div>
    </div>
  );
}