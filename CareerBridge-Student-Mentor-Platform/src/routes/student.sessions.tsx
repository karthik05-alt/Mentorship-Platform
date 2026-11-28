import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/common/PageHeader";
import { initials, formatDate } from "@/utils/format";
import {
  CalendarDays,
  CalendarPlus,
  ExternalLink,
  Loader2,
  AlertCircle,
  RefreshCw,
  Clock,
  CheckCircle2,
  XCircle,
  History,
  AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import { getStudentSessions, getStudentMentorship } from "@/services/studentDashboardService";
import {
  scheduleSessionProposal,
  respondToSessionProposal,
  rescheduleSession,
  cancelSession,
  getSessionHistory,
  validateGoogleMeetUrlFrontend
} from "@/services/communicationService";

export const Route = createFileRoute("/student/sessions")({
  head: () => ({
    meta: [
      { title: "Sessions — CareerBridge" },
      {
        name: "description",
        content: "Track and schedule 1-on-1 mentorship sessions with Google Meet links.",
      },
      {
        property: "og:title",
        content: "Sessions — CareerBridge",
      },
      {
        property: "og:description",
        content: "Manage your mentoring sessions and proposals.",
      },
    ],
  }),
  component: SessionsPage,
});

function SessionsPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const {
    data: sessionsData,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery({
    queryKey: ["student-sessions", studentId],
    queryFn: () => getStudentSessions(studentId),
    enabled: !!studentId,
    refetchInterval: 4000
  });

  const { data: mentorship } = useQuery({
    queryKey: ["student-mentorship", studentId],
    queryFn: () => getStudentMentorship(studentId),
    enabled: !!studentId,
  });

  // Modal states
  const [openBook, setOpenBook] = useState(false);
  const [topic, setTopic] = useState("");
  const [sessionType, setSessionType] = useState("General Mentoring Session");
  const [agenda, setAgenda] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [sessionTime, setSessionTime] = useState("");
  const [duration, setDuration] = useState("45");
  const [meetingLink, setMeetingLink] = useState("");
  const [prepNotes, setPrepNotes] = useState("");
  const [meetError, setMeetError] = useState<string | null>(null);

  // Reschedule state
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false);
  const [targetSessionId, setTargetSessionId] = useState<number | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");

  // History state
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [sessionHistoryList, setSessionHistoryList] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Proposal Submission
  const bookMutation = useMutation({
    mutationFn: async () => {
      if (!mentorship?.mentorshipId) throw new Error("No active mentorship found");
      const fullDateTime = sessionTime ? `${sessionDate} ${sessionTime}:00` : `${sessionDate} 10:00:00`;

      const validation = validateGoogleMeetUrlFrontend(meetingLink);
      if (!validation.isValid) {
        throw new Error(validation.error || "Please enter a valid Google Meet link");
      }

      return scheduleSessionProposal({
        mentorship_id: mentorship.mentorshipId,
        topic: topic.trim(),
        session_type: sessionType,
        agenda: agenda.trim() || undefined,
        session_date: fullDateTime,
        duration: parseInt(duration, 10) || 45,
        meeting_link: meetingLink.trim(),
        prep_notes: prepNotes.trim() || undefined,
        proposed_by_role: "STUDENT",
        proposed_by_id: user?.id
      });
    },
    onSuccess: () => {
      toast.success("Session proposal submitted to your mentor!");
      setOpenBook(false);
      setTopic("");
      setAgenda("");
      setSessionDate("");
      setSessionTime("");
      setMeetingLink("");
      setPrepNotes("");
      setMeetError(null);
      queryClient.invalidateQueries({ queryKey: ["student-sessions", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-dashboard", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to schedule session");
    }
  });

  // Confirm or Decline proposal
  const respondMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "CONFIRM" | "DECLINE" }) =>
      respondToSessionProposal(id, action, user?.id),
    onSuccess: (_, { action }) => {
      toast.success(`Session proposal ${action.toLowerCase()}ed.`);
      queryClient.invalidateQueries({ queryKey: ["student-sessions", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-dashboard", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to respond to proposal");
    }
  });

  // Reschedule
  const rescheduleMutation = useMutation({
    mutationFn: async () => {
      if (!targetSessionId || !rescheduleDate) throw new Error("Please select a new date and time");
      return rescheduleSession(targetSessionId, rescheduleDate, rescheduleReason, user?.id, "STUDENT");
    },
    onSuccess: () => {
      toast.success("Reschedule request submitted to mentor.");
      setRescheduleDialogOpen(false);
      setTargetSessionId(null);
      setRescheduleDate("");
      setRescheduleReason("");
      queryClient.invalidateQueries({ queryKey: ["student-sessions", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to reschedule session");
    }
  });

  // Cancel
  const cancelMutation = useMutation({
    mutationFn: (id: number) => cancelSession(id, "Cancelled by student", user?.id, "STUDENT"),
    onSuccess: () => {
      toast.success("Session cancelled.");
      queryClient.invalidateQueries({ queryKey: ["student-sessions", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to cancel session");
    }
  });

  // View Audit Trail History
  const handleOpenHistory = async (sessionId: number) => {
    setLoadingHistory(true);
    setHistoryDialogOpen(true);
    try {
      const history = await getSessionHistory(sessionId);
      setSessionHistoryList(history);
    } catch {
      toast.error("Unable to load session history");
    } finally {
      setLoadingHistory(false);
    }
  };

  const handleMeetLinkChange = (val: string) => {
    setMeetingLink(val);
    if (!val) {
      setMeetError(null);
      return;
    }
    const res = validateGoogleMeetUrlFrontend(val);
    if (!res.isValid) {
      setMeetError(res.error || "Invalid Google Meet link");
    } else {
      setMeetError(null);
    }
  };

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Loading your session records from MySQL...</span>
      </div>
    );
  }

  if (isError || !sessionsData) {
    return (
      <div className="space-y-6">
        <PageHeader title="Sessions" description="Your 1-on-1 mentorship sessions." />
        <Card className="surface-card border-destructive/30 p-8 text-center">
          <AlertCircle className="mx-auto size-10 text-destructive mb-3" />
          <h3 className="text-lg font-semibold">Unable to load sessions</h3>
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

  const { upcoming = [], previous = [] } = sessionsData;
  const isMentorActive = mentorship?.status === "ACTIVE";

  // Separate confirmed from pending proposals
  const pendingProposals = upcoming.filter(
    (s: any) => s.status === "PENDING" || s.status === "RESCHEDULED"
  );
  const confirmedSessions = upcoming.filter(
    (s: any) => s.status === "CONFIRMED" || s.status === "SCHEDULED"
  );

  return (
    <>
      <PageHeader
        title="Sessions"
        description="Schedule and track 1-on-1 mentoring sessions with verified Google Meet links."
        action={
          isMentorActive ? (
            <Button onClick={() => setOpenBook(true)} className="gap-1.5 shadow-sm">
              <CalendarPlus className="size-4" /> Propose Session
            </Button>
          ) : undefined
        }
      />

      <Tabs defaultValue="confirmed" className="mt-6">
        <TabsList>
          <TabsTrigger value="confirmed" className="gap-1.5">
            Confirmed Sessions ({confirmedSessions.length})
          </TabsTrigger>
          <TabsTrigger value="proposals" className="gap-1.5">
            Pending Proposals ({pendingProposals.length})
            {pendingProposals.length > 0 && (
              <span className="size-2 rounded-full bg-amber-500 shrink-0" />
            )}
          </TabsTrigger>
          <TabsTrigger value="previous">
            Previous / Cancelled ({previous.length})
          </TabsTrigger>
        </TabsList>

        {/* 1. CONFIRMED SESSIONS */}
        <TabsContent value="confirmed" className="mt-6 space-y-4">
          {confirmedSessions.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {confirmedSessions.map((s: any) => (
                <Card key={s.id} className="surface-card border hover:border-primary/40 transition-colors shadow-xs">
                  <CardContent className="p-5">
                    <div className="flex items-start gap-3">
                      <Avatar className="size-11 border border-primary/20">
                        <AvatarFallback className="bg-primary/10 text-primary font-bold">
                          {initials(s.mentor)}
                        </AvatarFallback>
                      </Avatar>
                      <div className="min-w-0 flex-1">
                        <h4 className="font-semibold text-foreground truncate text-sm">{s.topic}</h4>
                        <p className="text-xs text-muted-foreground">
                          Mentor: {s.mentor} ({s.company})
                        </p>
                      </div>
                      <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
                        {s.status}
                      </Badge>
                    </div>

                    {s.agenda && (
                      <p className="mt-3 text-xs text-muted-foreground bg-muted/40 p-2 rounded-md">
                        <strong>Agenda:</strong> {s.agenda}
                      </p>
                    )}

                    <div className="mt-4 grid grid-cols-2 gap-2 text-xs text-muted-foreground border-t border-border pt-3">
                      <div>
                        <span className="block font-medium text-foreground">Date & Time</span>
                        <span>{formatDate(s.date)}</span>
                      </div>
                      <div>
                        <span className="block font-medium text-foreground">Duration</span>
                        <span>{s.duration}</span>
                      </div>
                    </div>

                    <div className="mt-4 flex flex-wrap gap-2">
                      {s.meetingLink ? (
                        <Button size="sm" className="flex-1 gap-1.5" asChild>
                          <a href={s.meetingLink} target="_blank" rel="noopener noreferrer">
                            <ExternalLink className="size-3.5" /> Join Google Meet
                          </a>
                        </Button>
                      ) : (
                        <Button size="sm" variant="outline" className="flex-1" disabled>
                          Meeting link pending
                        </Button>
                      )}

                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => {
                          setTargetSessionId(s.id);
                          setRescheduleDialogOpen(true);
                        }}
                      >
                        Reschedule
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        onClick={() => handleOpenHistory(s.id)}
                        title="Audit trail"
                      >
                        <History className="size-3.5" />
                      </Button>

                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-destructive hover:bg-destructive/10"
                        onClick={() => cancelMutation.mutate(s.id)}
                      >
                        Cancel
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="surface-card">
              <CardContent className="py-12 text-center">
                <CalendarDays className="mx-auto size-10 text-muted-foreground/50 mb-3" />
                <h4 className="font-semibold text-foreground">No upcoming confirmed sessions</h4>
                <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
                  {isMentorActive
                    ? "Click 'Propose Session' above to schedule a mentoring time with your assigned mentor."
                    : "No sessions confirmed yet."}
                </p>
                {isMentorActive ? (
                  <Button size="sm" className="mt-4" onClick={() => setOpenBook(true)}>
                    <CalendarPlus className="mr-1.5 size-4" /> Propose Session
                  </Button>
                ) : null}
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* 2. PENDING PROPOSALS */}
        <TabsContent value="proposals" className="mt-6 space-y-4">
          {pendingProposals.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {pendingProposals.map((s: any) => {
                const isProposedByMe = s.proposedByRole === "STUDENT";

                return (
                  <Card key={s.id} className="surface-card border-amber-500/30 bg-amber-500/5 shadow-xs">
                    <CardContent className="p-5">
                      <div className="flex items-start justify-between gap-3">
                        <div>
                          <Badge variant="outline" className="text-amber-600 border-amber-500/30 bg-amber-50 text-[10px] mb-1">
                            {s.status === "RESCHEDULED" ? "Reschedule Proposed" : "Pending Confirmation"}
                          </Badge>
                          <h4 className="font-semibold text-foreground text-sm">{s.topic}</h4>
                          <p className="text-xs text-muted-foreground">Mentor: {s.mentor}</p>
                        </div>
                        <Badge variant="secondary" className="text-[10px]">
                          {isProposedByMe ? "Proposed by You" : "Proposed by Mentor"}
                        </Badge>
                      </div>

                      {s.agenda && (
                        <p className="mt-2.5 text-xs text-muted-foreground">
                          <strong>Agenda:</strong> {s.agenda}
                        </p>
                      )}

                      {s.rescheduleReason && (
                        <p className="mt-1.5 text-xs text-amber-700 bg-amber-100/50 p-2 rounded">
                          <strong>Reschedule Note:</strong> {s.rescheduleReason}
                        </p>
                      )}

                      <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground border-t border-border pt-2.5">
                        <div>
                          <span className="block font-medium text-foreground">Proposed Time</span>
                          <span>{formatDate(s.date)}</span>
                        </div>
                        <div>
                          <span className="block font-medium text-foreground">Duration</span>
                          <span>{s.duration}</span>
                        </div>
                      </div>

                      <div className="mt-4 flex gap-2">
                        {!isProposedByMe ? (
                          <>
                            <Button
                              size="sm"
                              className="flex-1 bg-emerald-600 hover:bg-emerald-700 text-white gap-1"
                              onClick={() => respondMutation.mutate({ id: s.id, action: "CONFIRM" })}
                              disabled={respondMutation.isPending}
                            >
                              <CheckCircle2 className="size-3.5" /> Accept Proposal
                            </Button>
                            <Button
                              size="sm"
                              variant="outline"
                              className="text-destructive border-destructive/30 hover:bg-destructive/10"
                              onClick={() => respondMutation.mutate({ id: s.id, action: "DECLINE" })}
                              disabled={respondMutation.isPending}
                            >
                              <XCircle className="size-3.5" /> Decline
                            </Button>
                          </>
                        ) : (
                          <div className="flex items-center justify-between w-full text-xs text-muted-foreground">
                            <span>Awaiting mentor acceptance</span>
                            <Button
                              size="sm"
                              variant="ghost"
                              className="text-destructive h-7 text-xs"
                              onClick={() => cancelMutation.mutate(s.id)}
                            >
                              Cancel Proposal
                            </Button>
                          </div>
                        )}
                      </div>
                    </CardContent>
                  </Card>
                );
              })}
            </div>
          ) : (
            <Card className="surface-card">
              <CardContent className="py-10 text-center">
                <Clock className="mx-auto size-8 text-muted-foreground/40 mb-2" />
                <p className="text-sm font-semibold text-foreground">No pending proposals</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  All mentoring session proposals have been resolved.
                </p>
              </CardContent>
            </Card>
          )}
        </TabsContent>

        {/* 3. PREVIOUS SESSIONS */}
        <TabsContent value="previous" className="mt-6 space-y-4">
          {previous.length > 0 ? (
            <div className="grid gap-4 md:grid-cols-2">
              {previous.map((s: any) => (
                <Card key={s.id} className="surface-card opacity-80">
                  <CardContent className="p-5">
                    <div className="flex items-start justify-between">
                      <div>
                        <h4 className="font-semibold text-sm">{s.topic}</h4>
                        <p className="text-xs text-muted-foreground">With: {s.mentor}</p>
                      </div>
                      <Badge variant="outline" className="text-xs">
                        {s.status}
                      </Badge>
                    </div>
                    <div className="mt-3 text-xs text-muted-foreground flex justify-between border-t pt-2">
                      <span>{formatDate(s.date)}</span>
                      <span>{s.duration}</span>
                    </div>
                    <div className="mt-3 flex justify-end">
                      <Button
                        size="sm"
                        variant="ghost"
                        className="text-xs h-7 gap-1"
                        onClick={() => handleOpenHistory(s.id)}
                      >
                        <History className="size-3" /> Audit Trail
                      </Button>
                    </div>
                  </CardContent>
                </Card>
              ))}
            </div>
          ) : (
            <Card className="surface-card py-10 text-center text-xs text-muted-foreground">
              No previous mentoring session records found.
            </Card>
          )}
        </TabsContent>
      </Tabs>

      {/* SCHEDULE SESSION MODAL */}
      <Dialog open={openBook} onOpenChange={setOpenBook}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <DialogTitle>Propose a Mentoring Session</DialogTitle>
            <DialogDescription>
              Submit a 1-on-1 session proposal with your verified Google Meet link.
            </DialogDescription>
          </DialogHeader>

          <form
            onSubmit={(e) => {
              e.preventDefault();
              bookMutation.mutate();
            }}
            className="space-y-3.5 py-2 text-sm"
          >
            <div>
              <Label className="mb-1 block">Session Type *</Label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={sessionType}
                onChange={(e) => setSessionType(e.target.value)}
              >
                <option value="Introductory Session">Introductory Session</option>
                <option value="Doubt-Clearing Session">Doubt-Clearing Session</option>
                <option value="Technical Guidance">Technical Guidance</option>
                <option value="Resume Review">Resume Review</option>
                <option value="Project Discussion">Project Discussion</option>
                <option value="Career Guidance">Career Guidance</option>
                <option value="Skill Gap Review">Skill Gap Review</option>
                <option value="Mock Interview Preparation">Mock Interview Preparation</option>
                <option value="Interview Feedback Discussion">Interview Feedback Discussion</option>
                <option value="General Mentoring Session">General Mentoring Session</option>
              </select>
            </div>

            <div>
              <Label className="mb-1 block">Session Title / Topic *</Label>
              <Input
                placeholder="e.g. Portfolio Review, Resume Deep Dive, System Design"
                value={topic}
                onChange={(e) => setTopic(e.target.value)}
                required
              />
            </div>

            <div>
              <Label className="mb-1 block">Discussion Agenda</Label>
              <Textarea
                placeholder="Key questions or areas you would like to cover during this session..."
                rows={2}
                value={agenda}
                onChange={(e) => setAgenda(e.target.value)}
              />
            </div>

            <div className="grid grid-cols-2 gap-3">
              <div>
                <Label className="mb-1 block">Date *</Label>
                <Input
                  type="date"
                  value={sessionDate}
                  onChange={(e) => setSessionDate(e.target.value)}
                  required
                />
              </div>
              <div>
                <Label className="mb-1 block">Start Time *</Label>
                <Input
                  type="time"
                  value={sessionTime}
                  onChange={(e) => setSessionTime(e.target.value)}
                  required
                />
              </div>
            </div>

            <div>
              <Label className="mb-1 block">Duration</Label>
              <select
                className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                value={duration}
                onChange={(e) => setDuration(e.target.value)}
              >
                <option value="30">30 minutes</option>
                <option value="45">45 minutes</option>
                <option value="60">60 minutes</option>
              </select>
            </div>

            {/* Google Meet Validation Section */}
            <div>
              <div className="flex items-center justify-between mb-1">
                <Label>Google Meet Link *</Label>
                <a
                  href="https://meet.google.com"
                  target="_blank"
                  rel="noopener noreferrer"
                  className="text-xs text-primary hover:underline flex items-center gap-1"
                >
                  Create Meeting <ExternalLink className="size-3" />
                </a>
              </div>
              <Input
                placeholder="https://meet.google.com/abc-defg-hij"
                value={meetingLink}
                onChange={(e) => handleMeetLinkChange(e.target.value)}
                className={meetError ? "border-destructive focus-visible:ring-destructive" : ""}
                required
              />
              {meetError ? (
                <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                  <AlertTriangle className="size-3" /> {meetError}
                </p>
              ) : (
                <p className="text-[11px] text-muted-foreground mt-1">
                  Create a meeting at meet.google.com and paste its link above.
                </p>
              )}
            </div>

            <div>
              <Label className="mb-1 block">Preparation Notes (Optional)</Label>
              <Input
                placeholder="e.g. Please review my GitHub repo beforehand"
                value={prepNotes}
                onChange={(e) => setPrepNotes(e.target.value)}
              />
            </div>

            <DialogFooter className="pt-2">
              <Button type="button" variant="outline" onClick={() => setOpenBook(false)}>
                Cancel
              </Button>
              <Button
                type="submit"
                disabled={bookMutation.isPending || !!meetError || !topic || !sessionDate}
              >
                {bookMutation.isPending ? (
                  <Loader2 className="size-4 animate-spin" />
                ) : (
                  "Submit Proposal"
                )}
              </Button>
            </DialogFooter>
          </form>
        </DialogContent>
      </Dialog>

      {/* RESCHEDULE MODAL */}
      <Dialog open={rescheduleDialogOpen} onOpenChange={setRescheduleDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reschedule Mentoring Session</DialogTitle>
            <DialogDescription>
              Propose an alternative date and time. Your mentor will receive a notification and email.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm">
            <div>
              <Label className="mb-1 block">New Date & Time *</Label>
              <Input
                type="datetime-local"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
                required
              />
            </div>
            <div>
              <Label className="mb-1 block">Reason for Rescheduling</Label>
              <Textarea
                placeholder="Explain why you are requesting to move this session..."
                value={rescheduleReason}
                onChange={(e) => setRescheduleReason(e.target.value)}
                rows={3}
              />
            </div>
          </div>
          <DialogFooter>
            <Button variant="outline" onClick={() => setRescheduleDialogOpen(false)}>
              Cancel
            </Button>
            <Button
              onClick={() => rescheduleMutation.mutate()}
              disabled={rescheduleMutation.isPending || !rescheduleDate}
            >
              {rescheduleMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : "Submit Reschedule"}
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* AUDIT TRAIL HISTORY MODAL */}
      <Dialog open={historyDialogOpen} onOpenChange={setHistoryDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Session Schedule History</DialogTitle>
            <DialogDescription>Audit trail of all proposals, reschedules, and status changes.</DialogDescription>
          </DialogHeader>
          <div className="py-2 text-xs space-y-2 max-h-60 overflow-y-auto">
            {loadingHistory ? (
              <div className="flex justify-center p-6 text-muted-foreground">
                <Loader2 className="size-5 animate-spin text-primary" />
              </div>
            ) : sessionHistoryList.length > 0 ? (
              sessionHistoryList.map((h) => (
                <div key={h.id} className="p-2.5 rounded-lg border bg-muted/20 space-y-1">
                  <div className="flex justify-between items-center">
                    <Badge variant="outline" className="text-[10px]">{h.action}</Badge>
                    <span className="text-muted-foreground">{formatDate(h.created_at)}</span>
                  </div>
                  <p className="text-foreground font-medium">{h.note || "Action recorded"}</p>
                  {h.new_date && (
                    <p className="text-muted-foreground">New time: {formatDate(h.new_date)}</p>
                  )}
                  <p className="text-[10px] text-muted-foreground">By: {h.performed_by_name || h.performed_by_role}</p>
                </div>
              ))
            ) : (
              <p className="text-center text-muted-foreground py-4">No audit events recorded.</p>
            )}
          </div>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default SessionsPage;