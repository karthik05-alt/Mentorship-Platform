import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import {
  TrendingUp,
  CalendarClock,
  Target,
  ArrowRight,
  Video,
  MessageSquare,
  UserCheck,
  AlertCircle,
  RefreshCw,
  Star,
  Briefcase,
  Award,
  CalendarPlus,
  Clock,
  ExternalLink,
  CheckCircle2,
  XCircle,
  Trophy
} from "lucide-react";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { StatCard } from "@/components/common/StatCard";
import { PageHeader } from "@/components/common/PageHeader";
import { initials, formatDate } from "@/utils/format";
import {
  getStudentDashboard,
  getStudentSessions,
  getStudentMockInterviews,
  type StudentDashboardData,
  type MockInterviewItem
} from "@/services/studentDashboardService";
import { respondToMockInterview } from "@/services/communicationService";
import { toast } from "sonner";

export const Route = createFileRoute("/student/")({
  head: () => ({
    meta: [
      { title: "Student Dashboard — CareerBridge" },
      { name: "description", content: "Track mentorship progress, upcoming sessions, and milestones." },
      { property: "og:title", content: "Student Dashboard — CareerBridge" },
      { property: "og:description", content: "Your real mentorship progress at a glance." },
    ],
  }),
  component: StudentDashboard,
});

function StudentDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const {
    data: dashboard,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery<StudentDashboardData>({
    queryKey: ["student-dashboard", studentId],
    queryFn: () => getStudentDashboard(studentId),
    enabled: !!studentId,
  });

  const { data: sessionsData } = useQuery({
    queryKey: ["student-sessions", studentId],
    queryFn: () => getStudentSessions(studentId),
    enabled: !!studentId,
  });

  const { data: mockInterviewsData } = useQuery<{
    upcoming: MockInterviewItem[];
    previous: MockInterviewItem[];
    averageScore: number | null;
  }>({
    queryKey: ["student-mock-interviews", studentId],
    queryFn: () => getStudentMockInterviews(studentId),
    enabled: !!studentId,
    refetchInterval: 4000
  });

  const respondInterviewMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "ACCEPT" | "DECLINE" }) =>
      respondToMockInterview(id, action, user?.id ? Number(user.id) : undefined),
    onSuccess: (_, { action }) => {
      toast.success(
        action === "ACCEPT"
          ? "Mock interview invitation accepted! You can now join when ready."
          : "Mock interview invitation declined."
      );
      queryClient.invalidateQueries({ queryKey: ["student-mock-interviews", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-dashboard", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update interview invitation");
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${user?.name ? user.name.split(" ")[0] : "Student"}`}
          description="Loading your live mentorship dashboard..."
        />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
          <Card className="surface-card p-6"><p className="text-sm text-muted-foreground">Loading progress...</p></Card>
          <Card className="surface-card p-6"><p className="text-sm text-muted-foreground">Loading sessions...</p></Card>
          <Card className="surface-card p-6"><p className="text-sm text-muted-foreground">Loading milestones...</p></Card>
        </div>
        <div className="grid gap-6 lg:grid-cols-3">
          <Card className="surface-card lg:col-span-2 p-8 text-center text-muted-foreground">Loading schedule...</Card>
          <Card className="surface-card p-8 text-center text-muted-foreground">Loading mentor details...</Card>
        </div>
      </div>
    );
  }

  if (isError || !dashboard) {
    return (
      <div className="space-y-6">
        <PageHeader
          title={`Welcome back, ${user?.name ? user.name.split(" ")[0] : "Student"}`}
          description="Your mentorship dashboard."
        />
        <Card className="surface-card border-destructive/30 p-8 text-center">
          <AlertCircle className="mx-auto size-10 text-destructive mb-3" />
          <h3 className="text-lg font-semibold">Unable to load your dashboard data</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "A connection error occurred while loading data."}
          </p>
          <Button onClick={() => refetch()} variant="outline" className="mt-4">
            <RefreshCw className="mr-2 size-4" /> Try Again
          </Button>
        </Card>
      </div>
    );
  }

  const { student, mentor, mentorshipStatus, progress, nextMilestone, upcomingSession, mockInterviewSummary } = dashboard;
  const firstName = student.name ? student.name.split(" ")[0] : (user?.name?.split(" ")[0] ?? "Student");

  const confirmedSessions = (sessionsData?.upcoming || []).filter(
    (s: any) => s.status === "CONFIRMED" || s.status === "SCHEDULED"
  );
  const pendingProposals = (sessionsData?.upcoming || []).filter(
    (s: any) => s.status === "PENDING" || s.status === "RESCHEDULED"
  );

  const pendingInterviewInvitation =
    (mockInterviewsData?.upcoming || []).find((i) => i.status === "INVITED") ||
    dashboard?.interviewInvitation;

  const confirmedInterview =
    (mockInterviewsData?.upcoming || []).find(
      (i) => i.status === "ACCEPTED" || i.status === "IN_PROGRESS" || i.status === "SCHEDULED"
    ) || dashboard?.upcomingInterview;

  const completedMocks = (mockInterviewsData?.previous || []).filter(
    (i) => i.status === "COMPLETED"
  );

  return (
    <>
      <PageHeader
        title={`Welcome back, ${firstName}!`}
        description={student.domain ? `Domain: ${student.domain} · Track your real progress and sessions.` : "Track your real mentorship progress and sessions."}
        action={
          <div className="flex flex-wrap gap-2">
            {mentorshipStatus === "ACTIVE" ? (
              <Button variant="outline" asChild>
                <Link to="/student/messages">
                  <MessageSquare className="mr-1.5 size-4" /> Message mentor
                </Link>
              </Button>
            ) : null}
            <Button asChild>
              <Link to="/student/interviews/book">
                <Video className="mr-1.5 size-4" /> Book mock interview
              </Link>
            </Button>
          </div>
        }
      />

      {/* Top 3 Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-3">
        <StatCard
          label="Mentorship Progress"
          value={`${progress.percentage}%`}
          icon={TrendingUp}
          progress={progress.percentage}
          hint={`${progress.completedMilestones} of ${progress.totalMilestones} milestones completed`}
        />
        <StatCard
          label="Upcoming Sessions"
          value={String(dashboard.upcomingSessionsCount)}
          icon={CalendarClock}
          hint={upcomingSession ? `Next: ${formatDate(upcomingSession.date)}` : "No upcoming sessions"}
        />
        <StatCard
          label="Milestones Completed"
          value={`${progress.completedMilestones}/${progress.totalMilestones}`}
          icon={Target}
          progress={(progress.completedMilestones / progress.totalMilestones) * 100}
          hint={`Stage: ${progress.currentStage}`}
        />
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Left Column: Upcoming Schedule & Mock Interviews */}
        <div className="space-y-6 lg:col-span-2 min-w-0">
          {/* 1. Live Mock Interview Invitation Alert Card */}
          {pendingInterviewInvitation && (
            <Card className="surface-card border-primary/40 bg-primary/5 shadow-xs">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] mb-1 font-semibold">
                      Live Mock Interview Invitation
                    </Badge>
                    <CardTitle className="text-base font-semibold">
                      {pendingInterviewInvitation.title || `${pendingInterviewInvitation.type} Mock Interview`}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Mentor: <strong>{pendingInterviewInvitation.mentor}</strong> · Target Role:{" "}
                      <strong>{pendingInterviewInvitation.role}</strong>
                    </p>
                  </div>
                  <Badge variant="outline">{pendingInterviewInvitation.duration}</Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center gap-1.5 text-foreground font-medium pt-1">
                  <Clock className="size-3.5 text-primary" />
                  <span>Scheduled: {formatDate(pendingInterviewInvitation.date)}</span>
                </div>
                {pendingInterviewInvitation.preparationInstructions && (
                  <p className="text-muted-foreground bg-background/80 p-2.5 rounded-lg border">
                    <strong>Instructions from Mentor:</strong>{" "}
                    {pendingInterviewInvitation.preparationInstructions}
                  </p>
                )}
                <div className="flex gap-2 pt-2 border-t">
                  <Button
                    size="sm"
                    className="flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs font-semibold"
                    onClick={() =>
                      respondInterviewMutation.mutate({
                        id: pendingInterviewInvitation.id,
                        action: "ACCEPT"
                      })
                    }
                    disabled={respondInterviewMutation.isPending}
                  >
                    <CheckCircle2 className="size-3.5" /> Accept Invitation
                  </Button>
                  <Button
                    size="sm"
                    variant="outline"
                    className="text-destructive border-destructive/30 hover:bg-destructive/10"
                    onClick={() =>
                      respondInterviewMutation.mutate({
                        id: pendingInterviewInvitation.id,
                        action: "DECLINE"
                      })
                    }
                    disabled={respondInterviewMutation.isPending}
                  >
                    <XCircle className="size-3.5" /> Reject
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* 2. Confirmed Live Mock Interview Card */}
          {confirmedInterview && (
            <Card className="surface-card border-emerald-500/30 bg-emerald-500/5 shadow-xs">
              <CardHeader className="pb-2">
                <div className="flex flex-wrap items-start justify-between gap-2">
                  <div>
                    <Badge className="bg-emerald-500/20 text-emerald-700 border-emerald-500/30 text-[10px] mb-1 font-semibold">
                      Confirmed Live Mock Interview
                    </Badge>
                    <CardTitle className="text-base font-semibold">
                      {confirmedInterview.title || `${confirmedInterview.type} Mock Interview`}
                    </CardTitle>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      Mentor: <strong>{confirmedInterview.mentor}</strong> · Target Role:{" "}
                      <strong>{confirmedInterview.role}</strong>
                    </p>
                  </div>
                  <Badge variant="outline" className="text-emerald-700 border-emerald-400 bg-emerald-50">
                    {confirmedInterview.status === "IN_PROGRESS" ? "In Progress" : "Accepted"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-3 text-xs">
                <div className="flex items-center gap-1.5 text-foreground font-medium pt-1">
                  <Clock className="size-3.5 text-emerald-600" />
                  <span>
                    Scheduled: {formatDate(confirmedInterview.date)} ({confirmedInterview.duration})
                  </span>
                </div>
                <div className="pt-2 border-t">
                  <Button
                    asChild
                    size="sm"
                    className="w-full gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs font-semibold"
                  >
                    <Link
                      to="/student/interviews/live"
                      search={{ interviewId: confirmedInterview.id }}
                    >
                      <Video className="size-3.5" /> Join Live Interview Room
                    </Link>
                  </Button>
                </div>
              </CardContent>
            </Card>
          )}

          {/* Upcoming Schedule Card */}
          <Card className="surface-card">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <div className="flex flex-wrap items-center gap-2">
                <CardTitle className="text-base font-semibold">Upcoming Schedule</CardTitle>
                {pendingProposals.length > 0 && (
                  <Badge variant="outline" className="border-amber-500/40 text-amber-600 bg-amber-500/10 text-[11px] font-medium">
                    {pendingProposals.length} Proposal{pendingProposals.length > 1 ? "s" : ""} Pending
                  </Badge>
                )}
              </div>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/student/sessions">
                  View all sessions <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent className="space-y-3">
              {pendingProposals.length > 0 && (
                <div className="flex items-center justify-between p-3 rounded-xl border border-amber-500/30 bg-amber-500/5 text-xs text-amber-800 dark:text-amber-300">
                  <div className="flex items-center gap-2">
                    <Clock className="size-4 shrink-0 text-amber-600" />
                    <span>
                      You have <strong>{pendingProposals.length} session proposal{pendingProposals.length > 1 ? "s" : ""}</strong> requiring action.
                    </span>
                  </div>
                  <Button size="sm" variant="outline" className="h-7 text-xs border-amber-500/40 text-amber-700 hover:bg-amber-100" asChild>
                    <Link to="/student/sessions">Review</Link>
                  </Button>
                </div>
              )}

              {confirmedSessions.length > 0 ? (
                confirmedSessions.slice(0, 2).map((s: any) => (
                  <div key={s.id} className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-4 bg-card hover:border-primary/30 transition-colors">
                    <Avatar className="size-10">
                      <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                        {initials(s.mentor || mentor?.name || "Mentor")}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate font-semibold text-foreground">{s.topic}</p>
                      <p className="text-xs text-muted-foreground mt-0.5">
                        {s.mentor || mentor?.name} {s.company ? `(${s.company})` : ""} · {formatDate(s.date)} · {s.duration}
                      </p>
                    </div>
                    <Badge variant="outline" className="border-green-500/30 text-green-700 bg-green-50/50">
                      Confirmed
                    </Badge>
                    {s.meetingLink ? (
                      <Button size="sm" asChild className="gap-1.5 shadow-sm">
                        <a href={s.meetingLink} target="_blank" rel="noopener noreferrer">
                          <ExternalLink className="size-3.5" /> Join Meeting
                        </a>
                      </Button>
                    ) : null}
                  </div>
                ))
              ) : upcomingSession ? (
                <div className="flex flex-wrap items-center gap-3 rounded-xl border border-border p-4 bg-card">
                  <Avatar className="size-10">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {initials(upcomingSession.mentorName)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">{upcomingSession.topic}</p>
                    <p className="text-xs text-muted-foreground mt-0.5">
                      {upcomingSession.mentorName} ({upcomingSession.mentorCompany}) · {formatDate(upcomingSession.date)} · {upcomingSession.duration} min
                    </p>
                  </div>
                  <Badge variant="outline" className="border-primary/30 text-primary">
                    {upcomingSession.status}
                  </Badge>
                  {upcomingSession.meetingLink ? (
                    <Button size="sm" asChild className="gap-1.5 shadow-sm">
                      <a href={upcomingSession.meetingLink} target="_blank" rel="noopener noreferrer">
                        <ExternalLink className="size-3.5" /> Join Meeting
                      </a>
                    </Button>
                  ) : null}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  <p>No upcoming sessions scheduled yet.</p>
                  {mentorshipStatus === "ACTIVE" && (
                    <Button variant="outline" size="sm" className="mt-3 gap-1.5" asChild>
                      <Link to="/student/sessions">
                        <CalendarPlus className="size-3.5" /> Propose a Session
                      </Link>
                    </Button>
                  )}
                </div>
              )}
            </CardContent>
          </Card>

          {/* Mock Interview Summary Card */}
          <Card className="surface-card">
            <CardHeader className="flex-row flex-wrap items-center justify-between gap-2 pb-3">
              <CardTitle className="text-base font-semibold">Mock Interview Summary</CardTitle>
              <Button variant="ghost" size="sm" asChild>
                <Link to="/student/interviews">
                  Interviews hub <ArrowRight className="ml-1 size-4" />
                </Link>
              </Button>
            </CardHeader>
            <CardContent>
              {mockInterviewSummary ? (
                <div className="space-y-4">
                  <div className="grid gap-4 sm:grid-cols-2">
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Completed Rounds</p>
                      <p className="mt-1 text-2xl font-bold text-foreground">{mockInterviewSummary.completedCount}</p>
                    </div>
                    <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                      <p className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">Average Score</p>
                      <p className="mt-1 text-2xl font-bold text-primary">{mockInterviewSummary.averageScore}/100</p>
                    </div>
                  </div>

                  {completedMocks.length > 0 && completedMocks[0] && (
                    <div className="pt-2 border-t">
                      <div className="flex flex-wrap items-center justify-between gap-2 p-3 rounded-xl border border-border/70 bg-card">
                        <div>
                          <p className="font-semibold text-xs text-foreground">
                            {completedMocks[0]?.title || `${completedMocks[0]?.type} Mock Interview`}
                          </p>
                          <p className="text-[11px] text-muted-foreground mt-0.5">
                            Conducted by {completedMocks[0]?.mentor} · {completedMocks[0]?.date ? formatDate(completedMocks[0].date) : ""}
                          </p>
                        </div>
                        <div className="flex items-center gap-2">
                          {completedMocks[0]?.score !== null && completedMocks[0]?.score !== undefined && (
                            <Badge variant="secondary" className="font-bold text-primary text-xs">
                              {completedMocks[0].score} / 100
                            </Badge>
                          )}
                          <Button asChild size="sm" variant="outline" className="h-7 text-xs gap-1">
                            <Link
                              to="/student/interviews/evaluation"
                              search={{ interviewId: completedMocks[0]?.id }}
                            >
                              <Trophy className="size-3 text-primary" /> View Report
                            </Link>
                          </Button>
                        </div>
                      </div>
                    </div>
                  )}
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-6 text-center text-sm text-muted-foreground">
                  Mock interviews not completed yet.
                </div>
              )}
            </CardContent>
          </Card>
        </div>

        {/* Right Column: My Mentor & Journey Snapshot */}
        <div className="space-y-6 min-w-0">
          {/* My Mentor Card */}
          <Card className="surface-card border-primary/20">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center justify-between">
                <span>My Mentor</span>
                <Badge
                  variant={
                    mentorshipStatus === "ACTIVE"
                      ? "default"
                      : mentorshipStatus === "PENDING"
                      ? "secondary"
                      : "outline"
                  }
                >
                  {mentorshipStatus === "ACTIVE"
                    ? "Active Mentor"
                    : mentorshipStatus === "PENDING"
                    ? "Assignment Pending"
                    : mentorshipStatus === "MENTOR_REJECTED"
                    ? "Reassignment Pending"
                    : "Unassigned"}
                </Badge>
              </CardTitle>
            </CardHeader>
            <CardContent>
              {mentorshipStatus === "ACTIVE" && mentor ? (
                <div className="space-y-4">
                  <div className="flex items-center gap-3">
                    <Avatar className="size-12">
                      <AvatarFallback className="bg-primary/10 text-primary font-bold">
                        {initials(mentor.name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="font-semibold text-foreground truncate">{mentor.name}</p>
                      <p className="text-xs text-muted-foreground truncate">{mentor.jobTitle} at {mentor.company}</p>
                      {mentor.rating ? (
                        <p className="flex items-center gap-1 text-xs text-warning mt-1">
                          <Star className="size-3 fill-warning text-warning" />
                          <span>{mentor.rating} rating</span>
                        </p>
                      ) : null}
                    </div>
                  </div>

                  <div className="grid grid-cols-2 gap-2 text-xs pt-2 border-t border-border">
                    <div>
                      <span className="text-muted-foreground block">Domain</span>
                      <span className="font-medium text-foreground">{mentor.domain || "—"}</span>
                    </div>
                    <div>
                      <span className="text-muted-foreground block">Experience</span>
                      <span className="font-medium text-foreground">{mentor.experience ? `${mentor.experience} yrs` : "—"}</span>
                    </div>
                  </div>

                  {mentor.skills && mentor.skills.length > 0 ? (
                    <div>
                      <span className="text-xs text-muted-foreground block mb-1.5 font-medium">Skills</span>
                      <div className="flex flex-wrap gap-1">
                        {mentor.skills.slice(0, 4).map((s) => (
                          <Badge key={s} variant="secondary" className="text-[11px] font-normal">
                            {s}
                          </Badge>
                        ))}
                        {mentor.skills.length > 4 ? (
                          <Badge variant="outline" className="text-[11px] font-normal">
                            +{mentor.skills.length - 4} more
                          </Badge>
                        ) : null}
                      </div>
                    </div>
                  ) : null}

                  <div className="flex gap-2 pt-2">
                    <Button size="sm" variant="default" className="flex-1" asChild>
                      <Link to="/student/my-mentor">View Mentor</Link>
                    </Button>
                    <Button size="sm" variant="outline" className="flex-1" asChild>
                      <Link to="/student/messages">Message</Link>
                    </Button>
                  </div>
                </div>
              ) : mentorshipStatus === "PENDING" ? (
                <div className="py-4 text-center">
                  <p className="text-sm font-semibold text-foreground">Mentor assignment pending</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Your profile has been submitted. The admin has requested a mentor match and is awaiting confirmation.
                  </p>
                </div>
              ) : mentorshipStatus === "MENTOR_REJECTED" ? (
                <div className="py-4 text-center">
                  <p className="text-sm font-semibold text-foreground">Awaiting Reassignment</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    Your previous mentor request was declined. Your profile is awaiting another mentor assignment.
                  </p>
                </div>
              ) : (
                <div className="py-6 text-center">
                  <UserCheck className="mx-auto size-8 text-muted-foreground/60 mb-2" />
                  <p className="text-sm font-medium text-foreground">No mentor assigned yet</p>
                  <p className="mt-1 text-xs text-muted-foreground">
                    An administrator will evaluate your domain and assign your dedicated mentor.
                  </p>
                </div>
              )}
            </CardContent>
          </Card>

          {/* Journey Snapshot Card */}
          <Card className="surface-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Journey Snapshot</CardTitle>
            </CardHeader>
            <CardContent>
              <div className="flex items-baseline justify-between">
                <span className="text-2xl font-bold text-primary">{progress.percentage}%</span>
                <span className="text-xs text-muted-foreground font-medium">
                  {progress.completedMilestones} of {progress.totalMilestones} done
                </span>
              </div>
              <Progress value={progress.percentage} className="mt-2 h-2" />

              <div className="mt-4 space-y-3 text-sm">
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Current Stage</p>
                  <p className="font-semibold text-foreground mt-0.5">{progress.currentStage}</p>
                </div>
                <div>
                  <p className="text-xs text-muted-foreground uppercase tracking-wide">Next Milestone</p>
                  <p className="font-semibold text-foreground mt-0.5">
                    {nextMilestone ? nextMilestone.title : "Your mentorship journey is up to date."}
                  </p>
                </div>
              </div>

              <Button variant="outline" className="mt-5 w-full" asChild>
                <Link to="/student/journey">Open journey tracker</Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
