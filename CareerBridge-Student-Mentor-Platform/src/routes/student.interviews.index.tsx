import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { formatDate } from "@/utils/format";
import {
  Video,
  Trophy,
  Gauge,
  Loader2,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  PlayCircle,
  MessageSquare,
  ShieldCheck,
  Clock
} from "lucide-react";
import { toast } from "sonner";
import { getStudentMockInterviews, type MockInterviewItem } from "@/services/studentDashboardService";
import { respondToMockInterview } from "@/services/communicationService";

export const Route = createFileRoute("/student/interviews/")({
  head: () => ({
    meta: [
      { title: "Live Mock Interviews — CareerBridge" },
      { name: "description", content: "Participate in mentor-scheduled mock interviews with webcam, microphone, and real speech-to-text transcripts." },
      { property: "og:title", content: "Live Mock Interviews — CareerBridge" },
      { property: "og:description", content: "Practise real interviews with scored feedback." },
    ],
  }),
  component: InterviewDashboard,
});

function InterviewDashboard() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const queryClient = useQueryClient();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const {
    data: mockData,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery<{
    upcoming: MockInterviewItem[];
    previous: MockInterviewItem[];
    averageScore: number | null;
  }>({
    queryKey: ["student-mock-interviews", studentId],
    queryFn: () => getStudentMockInterviews(studentId),
    enabled: !!studentId,
    refetchInterval: 4000
  });

  const respondMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "ACCEPT" | "DECLINE" }) =>
      respondToMockInterview(id, action, user?.id ? Number(user.id) : undefined),
    onSuccess: (_, { action }) => {
      toast.success(`Mock interview invitation ${action.toLowerCase()}ed.`);
      queryClient.invalidateQueries({ queryKey: ["student-mock-interviews", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update invitation");
    }
  });

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Loading mock interview records from MySQL...</span>
      </div>
    );
  }

  if (isError || !mockData) {
    return (
      <div className="space-y-6">
        <PageHeader title="Live Mock Interview" description="Practice rounds and mentor evaluations." />
        <Card className="surface-card border-destructive/30 p-8 text-center">
          <AlertCircle className="mx-auto size-10 text-destructive mb-3" />
          <h3 className="text-lg font-semibold">Unable to load mock interview records</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Error connecting to backend."}
          </p>
          <Button onClick={() => refetch()} variant="outline" className="mt-4">
            <RefreshCw className="mr-2 size-4" /> Try Again
          </Button>
        </Card>
      </div>
    );
  }

  const { upcoming = [], previous = [], averageScore } = mockData;

  const incomingInvitations = upcoming.filter((i) => i.status === "INVITED");
  const acceptedUpcoming = upcoming.filter((i) => i.status === "ACCEPTED" || i.status === "SCHEDULED" || i.status === "IN_PROGRESS");

  return (
    <>
      <PageHeader
        title="Live Mock Interview"
        description="Formal practice rounds initiated by your mentor with hardware verification, real audio capture, and evidence-based reports."
        action={
          <Button asChild variant="outline" size="sm" className="gap-1.5">
            <Link to="/student/messages">
              <MessageSquare className="size-3.5" /> Message Mentor
            </Link>
          </Button>
        }
      />

      {/* Stats */}
      <div className="grid gap-4 sm:grid-cols-3">
        <StatCard
          label="Upcoming Rounds"
          value={String(acceptedUpcoming.length)}
          icon={Video}
          hint={acceptedUpcoming[0] ? `Next: ${formatDate(acceptedUpcoming[0].date)}` : "None scheduled"}
        />
        <StatCard
          label="Completed Rounds"
          value={String(previous.length)}
          icon={Trophy}
          hint={previous.length > 0 ? `${previous.length} evaluated` : "None completed"}
        />
        <StatCard
          label="Average Score"
          value={averageScore !== null ? `${averageScore}/100` : "—"}
          icon={Gauge}
          progress={averageScore !== null ? averageScore : 0}
          hint={averageScore !== null ? "Derived from evidence-based transcript evaluations" : "No interview scores recorded yet"}
        />
      </div>

      <div className="mt-6">
        <Tabs defaultValue={incomingInvitations.length > 0 ? "invitations" : "upcoming"}>
          <TabsList>
            <TabsTrigger value="invitations" className="gap-1.5">
              Invitations ({incomingInvitations.length})
              {incomingInvitations.length > 0 && (
                <span className="size-2 rounded-full bg-primary shrink-0 animate-pulse" />
              )}
            </TabsTrigger>
            <TabsTrigger value="upcoming">
              Confirmed Schedule ({acceptedUpcoming.length})
            </TabsTrigger>
            <TabsTrigger value="completed">
              Completed & Evaluated ({previous.length})
            </TabsTrigger>
          </TabsList>

          {/* 1. INCOMING INVITATIONS */}
          <TabsContent value="invitations" className="mt-6 space-y-4">
            {incomingInvitations.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {incomingInvitations.map((inv) => (
                  <Card key={inv.id} className="surface-card border-primary/40 bg-primary/5 shadow-xs">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <Badge className="bg-primary/20 text-primary border-primary/30 text-[10px] mb-1">
                            New Invitation
                          </Badge>
                          <CardTitle className="text-base font-semibold">{inv.type} Mock Interview</CardTitle>
                          <CardDescription className="text-xs text-muted-foreground mt-0.5">
                            Target Role: <strong>{inv.role}</strong> · From: {inv.mentor}
                          </CardDescription>
                        </div>
                        <Badge variant="outline">{inv.duration}</Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 text-xs">
                      <div className="flex items-center gap-1.5 text-foreground font-medium pt-1">
                        <Clock className="size-3.5 text-primary" />
                        <span>Scheduled: {formatDate(inv.date)}</span>
                      </div>

                      {(inv as any).preparationInstructions && (
                        <p className="text-muted-foreground bg-background/80 p-2.5 rounded-lg border">
                          <strong>Instructions from Mentor:</strong> {(inv as any).preparationInstructions}
                        </p>
                      )}

                      <div className="flex gap-2 pt-2 border-t">
                        <Button
                          size="sm"
                          className="flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white"
                          onClick={() => respondMutation.mutate({ id: inv.id, action: "ACCEPT" })}
                          disabled={respondMutation.isPending}
                        >
                          <CheckCircle2 className="size-3.5" /> Accept Invitation
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-destructive border-destructive/30 hover:bg-destructive/10"
                          onClick={() => respondMutation.mutate({ id: inv.id, action: "DECLINE" })}
                          disabled={respondMutation.isPending}
                        >
                          <XCircle className="size-3.5" /> Decline
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="surface-card py-10 text-center text-xs text-muted-foreground">
                <ShieldCheck className="size-8 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm font-semibold text-foreground">No pending interview invitations</p>
                <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
                  Your assigned mentor initiates mock interview invitations. You can request a session via Messages.
                </p>
              </Card>
            )}
          </TabsContent>

          {/* 2. CONFIRMED SCHEDULE */}
          <TabsContent value="upcoming" className="mt-6 space-y-4">
            {acceptedUpcoming.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {acceptedUpcoming.map((item) => (
                  <Card key={item.id} className="surface-card border shadow-xs hover:border-primary/40 transition-colors">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-base font-semibold">{item.type} Mock Interview</CardTitle>
                          <CardDescription className="text-xs text-muted-foreground mt-0.5">
                            Target Role: {item.role} · Mentor: {item.mentor}
                          </CardDescription>
                        </div>
                        <Badge variant="outline" className="text-primary border-primary/30">
                          {item.status}
                        </Badge>
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 text-xs">
                      <div className="flex items-center gap-1.5 text-foreground font-medium">
                        <Clock className="size-3.5 text-primary" />
                        <span>{formatDate(item.date)} ({item.duration})</span>
                      </div>

                      {(item as any).preparationInstructions && (
                        <p className="text-muted-foreground bg-muted/30 p-2.5 rounded-lg border">
                          <strong>Prep:</strong> {(item as any).preparationInstructions}
                        </p>
                      )}

                      <div className="pt-2 border-t flex flex-col sm:flex-row gap-2">
                        <Button asChild size="sm" className="flex-1 gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs font-semibold">
                          <Link to="/student/interviews/live" search={{ interviewId: item.id }}>
                            <Video className="size-3.5" /> Join Live Interview
                          </Link>
                        </Button>
                        <Button asChild size="sm" variant="outline" className="gap-1.5 text-xs">
                          <Link to="/student/interviews/waiting">
                            Hardware Test
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="surface-card py-10 text-center text-xs text-muted-foreground">
                No confirmed mock interviews on your schedule. Accept an invitation or ask your mentor to schedule one.
              </Card>
            )}
          </TabsContent>

          {/* 3. COMPLETED & EVALUATED */}
          <TabsContent value="completed" className="mt-6 space-y-4">
            {previous.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {previous.map((item) => (
                  <Card key={item.id} className="surface-card border shadow-xs">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between">
                        <div>
                          <CardTitle className="text-sm font-semibold">{item.type} Interview</CardTitle>
                          <CardDescription className="text-xs text-muted-foreground">
                            Role: {item.role} · Mentor: {item.mentor}
                          </CardDescription>
                        </div>
                        {item.score !== null ? (
                          <span className="text-lg font-bold text-primary">{item.score}/100</span>
                        ) : (
                          <Badge variant="outline" className="text-xs">Under Review</Badge>
                        )}
                      </div>
                    </CardHeader>

                    <CardContent className="space-y-3 text-xs">
                      <p className="text-muted-foreground">Conducted: {formatDate(item.date)}</p>

                      {item.feedback ? (
                        <p className="text-muted-foreground bg-muted/30 p-2 rounded line-clamp-2">
                          &ldquo;{item.feedback}&rdquo;
                        </p>
                      ) : null}

                      <div className="pt-2 border-t">
                        <Button asChild size="sm" variant="outline" className="w-full gap-1.5">
                          <Link to="/student/interviews/evaluation" search={{ interviewId: item.id }}>
                            <PlayCircle className="size-3.5" /> View Final Report
                          </Link>
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="surface-card py-10 text-center text-xs text-muted-foreground">
                No completed mock interviews yet.
              </Card>
            )}
          </TabsContent>
        </Tabs>
      </div>
    </>
  );
}

export default InterviewDashboard;
