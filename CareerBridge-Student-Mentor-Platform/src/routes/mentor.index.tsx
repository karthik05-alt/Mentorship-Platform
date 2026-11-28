import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { initials, formatDate } from "@/utils/format";
import {
  Users,
  GraduationCap,
  Inbox,
  Star,
  Check,
  X,
  Loader2,
  ArrowRight,
  CalendarDays,
  MessageSquare,
  ClipboardCheck,
  ExternalLink,
  AlertCircle,
  RefreshCw,
  Eye,
  School,
  Sparkles,
  CalendarPlus,
  Clock
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchMentorDashboard,
  respondToMentorRequest,
  type MentorDashboardData,
  type PendingRequest,
  type MentorStudent
} from "@/services/mentorDashboardService";

export const Route = createFileRoute("/mentor/")({
  head: () => ({
    meta: [
      { title: "Mentor Dashboard — CareerBridge" },
      { name: "description", content: "Manage active students, pending requests, and mentorship pairing." },
      { property: "og:title", content: "Mentor Dashboard — CareerBridge" },
      { property: "og:description", content: "Your authenticated mentoring workload from MySQL." },
    ],
  }),
  component: MentorDashboard,
});

function MentorDashboard() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const backendMentorId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  // Dialog states
  const [rejectingRequest, setRejectingRequest] = useState<PendingRequest | null>(null);
  const [viewingStudent, setViewingStudent] = useState<PendingRequest | MentorStudent | null>(null);

  // 1. Fetch real dashboard data from MySQL
  const {
    data,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery<MentorDashboardData>({
    queryKey: ["mentor-dashboard", backendMentorId],
    queryFn: () => fetchMentorDashboard(backendMentorId),
    enabled: !!backendMentorId,
    staleTime: 1000 * 30, // 30 seconds
  });

  // Handle Accept / Reject Mutation
  const respondMutation = useMutation({
    mutationFn: async ({ requestId, action }: { requestId: number; action: "ACCEPT" | "REJECT" }) => {
      return respondToMentorRequest(requestId, action, backendMentorId);
    },
    onSuccess: (res, variables) => {
      if (variables.action === "ACCEPT") {
        toast.success("Mentorship request accepted! Student is now actively assigned.");
      } else {
        toast.success("Mentorship request rejected.");
      }
      setRejectingRequest(null);
      queryClient.invalidateQueries({ queryKey: ["mentor-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["mentor-requests"] });
      queryClient.invalidateQueries({ queryKey: ["mentor-students"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to respond to request");
    }
  });

  if (isLoading) {
    return (
      <div className="space-y-6">
        <div className="h-16 w-1/3 rounded-xl bg-muted/60 animate-pulse" />
        <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
          {[1, 2, 3, 4].map((i) => (
            <div key={i} className="h-28 rounded-xl bg-muted/40 border border-border animate-pulse p-4 flex flex-col justify-between">
              <div className="h-4 w-24 bg-muted/70 rounded" />
              <div className="h-8 w-16 bg-muted/80 rounded" />
            </div>
          ))}
        </div>
        <div className="grid gap-6 lg:grid-cols-2">
          <div className="h-72 rounded-xl bg-muted/30 border border-border animate-pulse" />
          <div className="h-72 rounded-xl bg-muted/30 border border-border animate-pulse" />
        </div>
      </div>
    );
  }

  if (isError || !data) {
    return (
      <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-card my-8">
        <AlertCircle className="size-12 text-destructive mb-3" />
        <h3 className="text-lg font-semibold">Unable to load dashboard data</h3>
        <p className="text-sm text-muted-foreground mt-1 max-w-md">
          {error instanceof Error ? error.message : "Failed to connect to the backend server. Please verify your connection."}
        </p>
        <Button onClick={() => refetch()} variant="outline" className="mt-4 gap-2">
          <RefreshCw className="size-4" /> Retry
        </Button>
      </div>
    );
  }

  const {
    mentor,
    activeMentees,
    capacity,
    pendingRequests,
    rating,
    pendingReviews,
    unreadMessages,
    activeStudents,
    pendingRequestsList,
    upcomingSessions
  } = data;

  // Formatting strings strictly according to actual data
  const mentorName = mentor.name || user?.name || "Mentor";
  const headerSubtitle = mentor.jobTitle
    ? `${mentor.jobTitle}${mentor.company ? ` at ${mentor.company}` : ""} · ${mentor.primaryDomain || ""}`
    : "Your mentoring console and student workload.";

  // Mentee Capacity Display
  const capacityDisplay = capacity.isConfigured && capacity.maximum !== null
    ? `${capacity.current} / ${capacity.maximum}`
    : "Capacity not configured";

  const capacityHint = capacity.isConfigured
    ? "Current / Max capacity"
    : "No limit configured";

  // Mentor Rating Display
  const ratingDisplay = rating.hasRatings && rating.average !== null
    ? `${rating.average} / 5`
    : "No ratings yet";

  const ratingHint = rating.hasRatings
    ? `Based on ${rating.count} review${rating.count > 1 ? "s" : ""}`
    : "Awaiting student reviews";

  return (
    <>
      {/* 1. Mentor Dashboard Header */}
      <PageHeader
        title={`Welcome, ${mentorName}`}
        description={headerSubtitle}
      />

      {/* 2-5. Stat Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4 mt-6">
        <StatCard
          label="ACTIVE MENTEES"
          value={String(activeMentees)}
          icon={Users}
          hint={activeMentees > 0 ? "Current paired students" : "No active mentees yet"}
        />
        <StatCard
          label="MENTEE CAPACITY"
          value={capacityDisplay}
          icon={GraduationCap}
          hint={capacityHint}
        />
        <StatCard
          label="PENDING REQUESTS"
          value={String(pendingRequests)}
          icon={Inbox}
          hint={pendingRequests > 0 ? "Awaiting your response" : "No pending requests"}
        />
        <StatCard
          label="MENTOR RATING"
          value={ratingDisplay}
          icon={Star}
          hint={ratingHint}
        />
      </div>

      {/* Main Grid: Pending Requests & Active Mentees */}
      <div className="mt-6 grid gap-6 lg:grid-cols-2">
        {/* 6. Pending Mentorship Requests Section */}
        <Card className="surface-card shadow-sm border">
          <CardHeader className="flex-row items-center justify-between border-b pb-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Inbox className="size-4 text-primary" /> Pending Mentorship Requests
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Admin-matched student requests awaiting your review
              </CardDescription>
            </div>
            <Badge variant={pendingRequests > 0 ? "default" : "secondary"} className="font-semibold">
              {pendingRequests}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-4 pt-4">
            {pendingRequestsList.length > 0 ? (
              pendingRequestsList.map((req) => (
                <div
                  key={req.mentorship_id}
                  className="flex flex-col gap-3 rounded-xl border border-primary/20 bg-primary/5 p-4 shadow-xs"
                >
                  <div className="flex items-center gap-3">
                    <Avatar className="size-11 border border-primary/20">
                      <AvatarFallback className="bg-primary/10 text-sm font-semibold text-primary">
                        {initials(req.student_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0 flex-1">
                      <p className="truncate text-base font-semibold text-foreground">{req.student_name}</p>
                      <p className="text-xs text-muted-foreground">{req.careerGoal || "Student"}</p>
                    </div>
                    {req.match_score ? (
                      <Badge variant="secondary" className="text-xs font-medium">
                        {req.match_score}% Match
                      </Badge>
                    ) : (
                      <Badge variant="outline" className="bg-background text-xs">
                        {req.status}
                      </Badge>
                    )}
                  </div>

                  <div className="flex flex-wrap items-center gap-2 text-xs">
                    {req.domain && (
                      <Badge variant="secondary" className="text-xs font-normal">
                        {req.domain}
                      </Badge>
                    )}
                    {req.college && (
                      <span className="text-muted-foreground flex items-center gap-1">
                        <School className="size-3" /> {req.college} {req.year ? `· ${req.year}` : ""}
                      </span>
                    )}
                  </div>

                  {/* Skills tags */}
                  {req.skills && req.skills.length > 0 && (
                    <div className="flex flex-wrap gap-1.5 pt-1">
                      {req.skills.slice(0, 4).map((skill, idx) => (
                        <span
                          key={idx}
                          className="px-2 py-0.5 text-[11px] rounded-md bg-background border border-border text-foreground"
                        >
                          {skill}
                        </span>
                      ))}
                      {req.skills.length > 4 && (
                        <span className="text-[11px] text-muted-foreground self-center">
                          +{req.skills.length - 4} more
                        </span>
                      )}
                    </div>
                  )}

                  {req.request_date && (
                    <p className="text-[11px] text-muted-foreground">
                      Requested: {formatDate(req.request_date)}
                    </p>
                  )}

                  {/* Actions: View Student, Accept, Reject */}
                  <div className="flex items-center gap-2 mt-2 pt-2 border-t border-border/50">
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs gap-1"
                      onClick={() => setViewingStudent(req)}
                    >
                      <Eye className="size-3.5" /> View Student
                    </Button>
                    <Button
                      size="sm"
                      className="flex-1 bg-green-600 hover:bg-green-700 text-white shadow-xs text-xs gap-1"
                      onClick={() => respondMutation.mutate({ requestId: req.mentorship_id, action: "ACCEPT" })}
                      disabled={respondMutation.isPending}
                    >
                      <Check className="size-3.5" /> Accept
                    </Button>
                    <Button
                      size="sm"
                      variant="outline"
                      className="text-xs text-red-600 hover:text-red-700 border-red-200 hover:bg-red-50 gap-1"
                      onClick={() => setRejectingRequest(req)}
                      disabled={respondMutation.isPending}
                    >
                      <X className="size-3.5" /> Reject
                    </Button>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center p-8 text-muted-foreground border border-dashed rounded-xl">
                No pending mentorship requests at this time.
              </div>
            )}
          </CardContent>
        </Card>

        {/* 9. Active Mentees Section */}
        <Card className="surface-card shadow-sm border">
          <CardHeader className="flex-row items-center justify-between border-b pb-4">
            <div>
              <CardTitle className="text-base flex items-center gap-2">
                <Users className="size-4 text-primary" /> Active Mentees
              </CardTitle>
              <CardDescription className="text-xs mt-0.5">
                Students actively enrolled in your mentorship program
              </CardDescription>
            </div>
            <Badge variant="outline" className="font-semibold">{activeMentees}</Badge>
          </CardHeader>
          <CardContent className="space-y-3 pt-4">
            {activeStudents.length > 0 ? (
              activeStudents.map((s) => (
                <div
                  key={s.mentorship_id}
                  className="flex items-center justify-between rounded-xl border border-border p-3.5 hover:bg-muted/30 transition-colors"
                >
                  <div className="flex items-center gap-3 min-w-0">
                    <Avatar className="size-10">
                      <AvatarFallback className="bg-accent text-accent-foreground font-semibold">
                        {initials(s.student_name)}
                      </AvatarFallback>
                    </Avatar>
                    <div className="min-w-0">
                      <p className="truncate font-semibold text-foreground text-sm">{s.student_name}</p>
                      <p className="truncate text-xs text-muted-foreground">{s.careerGoal || "Assigned mentee"}</p>
                      <p className="text-[11px] text-primary/80 mt-0.5">
                        {s.domain ? `${s.domain}` : ""}{s.college ? ` · ${s.college}` : ""}
                      </p>
                    </div>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <Button
                      size="sm"
                      variant="ghost"
                      className="h-8 px-2 text-xs"
                      onClick={() => setViewingStudent(s)}
                    >
                      <Eye className="size-3.5 mr-1" /> Profile
                    </Button>
                    <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs">
                      Active
                    </Badge>
                  </div>
                </div>
              ))
            ) : (
              <div className="text-center p-8 text-muted-foreground border border-dashed rounded-xl">
                No active mentees yet.
              </div>
            )}

            {/* 10. View All Students in Detail */}
            <Button variant="outline" size="sm" className="w-full mt-2" asChild>
              <Link to="/mentor/students">
                View All Students in Detail <ArrowRight className="size-3.5 ml-1.5" />
              </Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* 11, 12, 13. Summaries: Upcoming Sessions, Interview Reviews, Messages */}
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        {/* 11. Upcoming Sessions */}
        <Card className="surface-card shadow-sm border">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <CalendarDays className="size-4 text-primary" /> Upcoming Sessions
            </CardTitle>
            <Badge variant="secondary" className="text-xs">
              {upcomingSessions.length}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 pt-1">
            {upcomingSessions.length > 0 ? (
              upcomingSessions.map((session) => {
                const isConfirmed = session.status === "CONFIRMED" || session.status === "SCHEDULED";
                const isPending = session.status === "PENDING" || session.status === "RESCHEDULED";
                return (
                  <div key={session.id} className="p-3 rounded-lg border bg-card text-xs space-y-1.5 hover:border-primary/30 transition-colors">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-foreground truncate">{session.student_name}</p>
                      <Badge
                        variant="outline"
                        className={
                          isConfirmed
                            ? "border-green-500/30 text-green-700 bg-green-50/50 text-[10px]"
                            : isPending
                            ? "border-amber-500/30 text-amber-700 bg-amber-50/50 text-[10px]"
                            : "text-[10px]"
                        }
                      >
                        {session.status}
                      </Badge>
                    </div>
                    <p className="text-muted-foreground truncate">{session.topic}</p>
                    <p className="text-[11px] text-primary font-medium">
                      {formatDate(session.session_date)} · {session.duration} mins
                    </p>
                    <div className="flex items-center gap-2 pt-1">
                      {isConfirmed && session.meeting_link ? (
                        <Button size="sm" variant="default" className="h-7 text-[11px] gap-1 px-2.5" asChild>
                          <a href={session.meeting_link} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="size-3" /> Join Meeting
                          </a>
                        </Button>
                      ) : isPending ? (
                        <Button size="sm" variant="outline" className="h-7 text-[11px] gap-1 px-2.5 border-amber-500/40 text-amber-700 hover:bg-amber-100" asChild>
                          <Link to="/mentor/sessions">
                            <Clock className="size-3" /> Review Proposal
                          </Link>
                        </Button>
                      ) : null}
                      <Button size="sm" variant="ghost" className="h-7 text-[11px] px-2 text-muted-foreground" asChild>
                        <Link to="/mentor/sessions">Manage</Link>
                      </Button>
                    </div>
                  </div>
                );
              })
            ) : (
              <div className="p-4 text-center border border-dashed rounded-lg text-xs text-muted-foreground">
                <p>No upcoming sessions.</p>
                <Button variant="outline" size="sm" className="mt-2.5 h-7 text-xs gap-1" asChild>
                  <Link to="/mentor/sessions">
                    <CalendarPlus className="size-3" /> Schedule Session
                  </Link>
                </Button>
              </div>
            )}
            <Button variant="ghost" size="sm" className="w-full text-xs" asChild>
              <Link to="/mentor/sessions">Manage Sessions &rarr;</Link>
            </Button>
          </CardContent>
        </Card>

        {/* 12. Interview Review Summary */}
        <Card className="surface-card shadow-sm border">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <ClipboardCheck className="size-4 text-primary" /> Interview Reviews
            </CardTitle>
            <Badge variant="secondary" className="text-xs">
              {pendingReviews}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 pt-1">
            <div className="p-3 rounded-lg border bg-muted/20 text-xs">
              <p className="text-muted-foreground">Pending Interview Reviews</p>
              <p className="text-2xl font-bold mt-1 text-foreground">
                {pendingReviews > 0 ? pendingReviews : "0"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {pendingReviews > 0
                  ? "Mock interviews awaiting score evaluation and feedback"
                  : "No pending interview reviews."}
              </p>
            </div>
            <Button variant="ghost" size="sm" className="w-full text-xs" asChild>
              <Link to="/mentor/interviews">View Mock Interviews &rarr;</Link>
            </Button>
          </CardContent>
        </Card>

        {/* 13. Messages Summary */}
        <Card className="surface-card shadow-sm border">
          <CardHeader className="flex-row items-center justify-between pb-3">
            <CardTitle className="text-sm font-semibold flex items-center gap-2">
              <MessageSquare className="size-4 text-primary" /> Mentee Messages
            </CardTitle>
            <Badge variant="secondary" className="text-xs">
              {unreadMessages}
            </Badge>
          </CardHeader>
          <CardContent className="space-y-3 pt-1">
            <div className="p-3 rounded-lg border bg-muted/20 text-xs">
              <p className="text-muted-foreground">Unread Messages</p>
              <p className="text-2xl font-bold mt-1 text-foreground">
                {unreadMessages > 0 ? unreadMessages : "0"}
              </p>
              <p className="text-[11px] text-muted-foreground mt-1">
                {unreadMessages > 0
                  ? "Unread messages received from your assigned students"
                  : "No unread messages."}
              </p>
            </div>
            <Button variant="ghost" size="sm" className="w-full text-xs" asChild>
              <Link to="/mentor/messages">Open Message Inbox &rarr;</Link>
            </Button>
          </CardContent>
        </Card>
      </div>

      {/* Confirmation Dialog for Rejecting Request */}
      <Dialog open={!!rejectingRequest} onOpenChange={(open) => !open && setRejectingRequest(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reject mentorship request?</DialogTitle>
            <DialogDescription>
              Are you sure you want to reject the mentorship request from{" "}
              <span className="font-semibold text-foreground">{rejectingRequest?.student_name}</span>?
              This will update the request status and preserve history.
            </DialogDescription>
          </DialogHeader>
          <DialogFooter className="flex sm:justify-end gap-2 mt-4">
            <Button
              type="button"
              variant="outline"
              onClick={() => setRejectingRequest(null)}
              disabled={respondMutation.isPending}
            >
              Cancel
            </Button>
            <Button
              type="button"
              variant="destructive"
              onClick={() => {
                if (rejectingRequest) {
                  respondMutation.mutate({ requestId: rejectingRequest.mentorship_id, action: "REJECT" });
                }
              }}
              disabled={respondMutation.isPending}
            >
              {respondMutation.isPending ? (
                <>
                  <Loader2 className="size-4 animate-spin mr-1.5" /> Rejecting...
                </>
              ) : (
                "Reject"
              )}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Student Details Dialog */}
      <Dialog open={!!viewingStudent} onOpenChange={(open) => !open && setViewingStudent(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <Avatar className="size-12">
                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-base">
                  {initials(viewingStudent?.student_name || "")}
                </AvatarFallback>
              </Avatar>
              <div>
                <DialogTitle>{viewingStudent?.student_name}</DialogTitle>
                <DialogDescription>{viewingStudent?.student_email}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3 py-2 text-sm">
            <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-muted/40 text-xs">
              <div>
                <p className="text-muted-foreground">Career Goal</p>
                <p className="font-semibold text-foreground">{viewingStudent?.careerGoal || "Not specified"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Primary Domain</p>
                <p className="font-semibold text-foreground">{viewingStudent?.domain || "Not specified"}</p>
              </div>
              <div className="mt-2">
                <p className="text-muted-foreground">College / University</p>
                <p className="font-semibold text-foreground">{viewingStudent?.college || "Not specified"}</p>
              </div>
              <div className="mt-2">
                <p className="text-muted-foreground">Department & Year</p>
                <p className="font-semibold text-foreground">
                  {viewingStudent?.department || ""} {viewingStudent?.year ? `(${viewingStudent.year})` : ""}
                </p>
              </div>
            </div>

            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1.5">Technical Skills</p>
              {viewingStudent?.skills && viewingStudent.skills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {viewingStudent.skills.map((skill, idx) => (
                    <Badge key={idx} variant="secondary" className="text-xs font-normal">
                      {skill}
                    </Badge>
                  ))}
                </div>
              ) : (
                <p className="text-xs text-muted-foreground italic">No specific skills listed.</p>
              )}
            </div>
          </div>

          <DialogFooter>
            <Button variant="outline" onClick={() => setViewingStudent(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default MentorDashboard;
