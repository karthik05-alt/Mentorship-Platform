import { createFileRoute, Link } from "@tanstack/react-router";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { getMentor } from "@/data/mockData";
import { Users, UserCheck, Activity, Award, Inbox, Timer, Bell } from "lucide-react";
import { useAuth } from "@/hooks/useAuth";
import { ResponsiveContainer, AreaChart, Area, XAxis, YAxis, Tooltip, CartesianGrid } from "recharts";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/")({
  head: () => ({
    meta: [
      { title: "Admin Overview — CareerBridge" },
      { name: "description", content: "Program-wide analytics: students, mentors, active mentorships, completions and response times." },
      { property: "og:title", content: "Admin Overview — CareerBridge" },
      { property: "og:description", content: "Run the mentorship program from one console." },
    ],
  }),
  component: AdminOverview,
});

interface DashboardStats {
  students: number;
  mentors: number;
  activeMentorships: number;
  completedPrograms: number;
  pendingRequests: number;
  growth: Array<{
    month: string;
    students: number;
    mentors: number;
  }>;
}

function AdminOverview() {
  const {
    data: dynamicStudents = [],
    isLoading: isLoadingStudents,
    isError: isStudentsError,
    error: studentsError,
  } = useQuery({
    queryKey: ['students'],
    queryFn: async () => {
      try {
        const res = await fetch("http://localhost:8081/api/student-profiles");
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.data)) return data.data;
        return [];
      } catch (err) {
        console.error("Failed to load dashboard statistics (students):", err);
        throw err;
      }
    }
  });

  const {
    data: dynamicMentors = [],
    isLoading: isLoadingMentors,
    isError: isMentorsError,
    error: mentorsError,
  } = useQuery({
    queryKey: ['mentors'],
    queryFn: async () => {
      try {
        const res = await fetch("http://localhost:8081/api/mentor-profiles");
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        if (Array.isArray(data)) return data;
        if (data && Array.isArray(data.data)) return data.data;
        return [];
      } catch (err) {
        console.error("Failed to load dashboard statistics (mentors):", err);
        throw err;
      }
    }
  });

  const {
    data: stats,
    isLoading: isLoadingStats,
    isError: isStatsError,
    error: statsError,
  } = useQuery<DashboardStats>({
    queryKey: ['admin-stats'],
    queryFn: async () => {
      try {
        const res = await fetch("http://localhost:8081/api/admin/dashboard-stats");
        if (!res.ok) throw new Error(`HTTP error! status: ${res.status}`);
        const data = await res.json();
        return (data?.data || data) as DashboardStats;
      } catch (err) {
        console.error("Failed to load dashboard statistics (admin-stats):", err);
        throw err;
      }
    }
  });

  // Calculate student count
  const studentCountValue = isLoadingStudents && isLoadingStats
    ? "Loading..."
    : (isStudentsError && isStatsError)
    ? "Unable to load"
    : (stats?.students ?? dynamicStudents.length).toString();

  // Calculate mentor count
  const mentorCountValue = isLoadingMentors && isLoadingStats
    ? "Loading..."
    : (isMentorsError && isStatsError)
    ? "Unable to load"
    : (stats?.mentors ?? dynamicMentors.length).toString();

  // Calculate active mentorship count
  const activeMentorshipsValue = isLoadingStats
    ? "Loading..."
    : isStatsError
    ? "Unable to load"
    : (stats?.activeMentorships ?? 0).toString();

  // Calculate completed programs count
  const completedProgramsValue = isLoadingStats
    ? "Loading..."
    : isStatsError
    ? "Unable to load"
    : (stats?.completedPrograms ?? 0).toString();

  // Calculate pending requests count
  const pendingRequestsValue = isLoadingStats && isLoadingStudents
    ? "Loading..."
    : isStatsError && isStudentsError
    ? "Unable to load"
    : (stats?.pendingRequests ?? dynamicStudents.filter((s: any) => s.status === "Pending").length).toString();

  const growthData = stats?.growth || [];

  const { user } = useAuth();
  const adminId = user?.id || 51;

  const { data: adminNotifications = [], refetch: refetchNotifs } = useQuery({
    queryKey: ['admin-notifications', adminId],
    queryFn: async () => {
      try {
        const res = await fetch(`http://localhost:8081/api/notifications?userId=${adminId}`);
        if (!res.ok) return [];
        return await res.json();
      } catch {
        return [];
      }
    },
    refetchInterval: 10000
  });

  const unreadNotifs = Array.isArray(adminNotifications) ? adminNotifications.filter((n: any) => !n.is_read) : [];

  return (
    <>
      <PageHeader title="Program Overview" description="Spring 2026 cohort health from MySQL." />

      {unreadNotifs.length > 0 && (
        <Card className="surface-card mb-6 border-blue-500/30 bg-blue-50/50 dark:bg-blue-950/20">
          <CardHeader className="py-3 px-4 flex-row items-center justify-between">
            <div className="flex items-center gap-2 text-sm font-semibold text-blue-700 dark:text-blue-400">
              <Bell className="size-4 animate-bounce" />
              <span>New Notifications</span>
              <Badge variant="secondary" className="ml-1 bg-blue-100 text-blue-800 dark:bg-blue-900 dark:text-blue-200">
                {unreadNotifs.length} unread
              </Badge>
            </div>
            <Button
              variant="ghost"
              size="sm"
              className="text-xs text-blue-600 hover:text-blue-800"
              onClick={async () => {
                try {
                  await fetch("http://localhost:8081/api/notifications/mark-all-read", {
                    method: "POST",
                    headers: { "Content-Type": "application/json" },
                    body: JSON.stringify({ userId: adminId })
                  });
                  refetchNotifs();
                  toast.success("All notifications marked as read");
                } catch {
                  toast.error("Failed to mark notifications read");
                }
              }}
            >
              Mark all as read
            </Button>
          </CardHeader>
          <CardContent className="py-2 px-4 space-y-2">
            {unreadNotifs.slice(0, 3).map((n: any) => (
              <div key={n.id} className="flex items-center justify-between text-xs py-1.5 border-b border-border/40 last:border-none">
                <div>
                  <span className="font-semibold text-foreground">{n.title}:</span>{" "}
                  <span className="text-muted-foreground">{n.message}</span>
                </div>
                <span className="text-[10px] text-muted-foreground shrink-0 ml-2">
                  {new Date(n.created_at).toLocaleTimeString([], { hour: '2-digit', minute: '2-digit' })}
                </span>
              </div>
            ))}
          </CardContent>
        </Card>
      )}

      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-6">
        <StatCard label="Students" value={studentCountValue} icon={Users} />
        <StatCard label="Mentors" value={mentorCountValue} icon={UserCheck} />
        <StatCard label="Active Mentorships" value={activeMentorshipsValue} icon={Activity} />
        <StatCard label="Completed Programs" value={completedProgramsValue} icon={Award} />
        <Link to="/admin/matching" className="block hover:ring-2 hover:ring-primary/20 transition-all cursor-pointer rounded-xl">
          <StatCard label="Pending Requests" value={pendingRequestsValue} icon={Inbox} />
        </Link>
        <StatCard label="Avg Response Time" value="11h" icon={Timer} progress={78} />
      </div>

      <Card className="surface-card mt-6">
        <CardHeader><CardTitle className="text-base">Platform growth</CardTitle></CardHeader>
        <CardContent>
          <div className="h-72">
            {isLoadingStats ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                Loading growth data...
              </div>
            ) : isStatsError || growthData.length === 0 ? (
              <div className="flex h-full items-center justify-center text-sm text-muted-foreground">
                No historical growth data available.
              </div>
            ) : (
              <ResponsiveContainer width="100%" height="100%">
                <AreaChart data={growthData} margin={{ left: -16, right: 8, top: 8 }}>
                  <CartesianGrid strokeDasharray="3 3" stroke="var(--border)" vertical={false} />
                  <XAxis dataKey="month" stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <YAxis stroke="var(--muted-foreground)" fontSize={12} tickLine={false} axisLine={false} />
                  <Tooltip contentStyle={{ borderRadius: 12, border: "1px solid var(--border)" }} />
                  <Area type="monotone" dataKey="students" stroke="var(--primary)" fill="var(--accent)" strokeWidth={2.5} />
                  <Area type="monotone" dataKey="mentors" stroke="var(--chart-3)" fill="transparent" strokeWidth={2} />
                </AreaChart>
              </ResponsiveContainer>
            )}
          </div>
        </CardContent>
      </Card>

      <Card className="surface-card mt-6">
        <CardHeader className="flex-row items-center justify-between">
          <CardTitle className="text-base">Recent mentorships</CardTitle>
          <Button variant="ghost" size="sm" asChild><Link to="/admin/students">All students</Link></Button>
        </CardHeader>
        <CardContent className="overflow-x-auto">
          {isLoadingStudents ? (
            <div className="py-8 text-center text-sm text-muted-foreground">Loading recent records...</div>
          ) : isStudentsError ? (
            <div className="py-8 text-center text-sm text-destructive">Failed to load recent mentorship records.</div>
          ) : (
            <Table>
              <TableHeader>
                <TableRow><TableHead>Student</TableHead><TableHead>Mentor</TableHead><TableHead>Domain</TableHead><TableHead>Progress</TableHead><TableHead>Status</TableHead><TableHead /></TableRow>
              </TableHeader>
              <TableBody>
                {dynamicStudents.slice(0, 6).map((s: any) => {
                  const assignedMentor = dynamicMentors.find((m: any) => m.id === s.mentorId || m.databaseId === s.mentorId) || getMentor(s.mentorId);
                  return (
                    <TableRow key={s.id}>
                      <TableCell className="font-medium">{s.name}</TableCell>
                      <TableCell>{assignedMentor?.name || (s.mentorId ? "Assigned Mentor" : "Unassigned")}</TableCell>
                      <TableCell>{s.domain || "N/A"}</TableCell>
                      <TableCell>{s.progress ?? 0}%</TableCell>
                      <TableCell><Badge variant={s.status === "Active" ? "default" : s.status === "Completed" ? "secondary" : "outline"}>{s.status}</Badge></TableCell>
                      <TableCell className="text-right">
                        <Button size="sm" variant="ghost" onClick={() => toast.info(`Opening ${s.name}'s record`)}>View</Button>
                      </TableCell>
                    </TableRow>
                  );
                })}
              </TableBody>
            </Table>
          )}
        </CardContent>
      </Card>
      <p className="mt-4 text-sm text-muted-foreground">
        {isLoadingMentors ? "Loading mentors..." : isMentorsError ? "Could not load mentor count." : `${dynamicMentors.length} mentors loaded from MySQL.`}
      </p>
    </>
  );
}
