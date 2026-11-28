import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { PageHeader } from "@/components/common/PageHeader";
import { formatDate } from "@/utils/format";
import {
  CalendarDays,
  Plus,
  Loader2,
  ExternalLink,
  Clock,
  AlertCircle,
  RefreshCw,
  CheckCircle2,
  XCircle,
  History,
  AlertTriangle
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchMentorSessions,
  fetchMentorStudents,
  type MentorStudent
} from "@/services/mentorDashboardService";
import {
  scheduleSessionProposal,
  respondToSessionProposal,
  rescheduleSession,
  cancelSession,
  getSessionHistory,
  validateGoogleMeetUrlFrontend,
  completeSession
} from "@/services/communicationService";

export const Route = createFileRoute("/mentor/sessions")({
  head: () => ({
    meta: [
      { title: "Mentor Sessions — CareerBridge" },
      { name: "description", content: "Your scheduled and completed mentoring sessions with students." },
      { property: "og:title", content: "Mentor Sessions — CareerBridge" },
      { property: "og:description", content: "Manage your mentoring schedule and proposals." },
    ],
  }),
  component: MentorSessions,
});

function MentorSessions() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const backendMentorId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  // Schedule modal state
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [selectedMentorshipId, setSelectedMentorshipId] = useState<number | "">("");
  const [topic, setTopic] = useState("");
  const [sessionType, setSessionType] = useState("General Mentoring Session");
  const [agenda, setAgenda] = useState("");
  const [sessionDate, setSessionDate] = useState("");
  const [duration, setDuration] = useState("45");
  const [meetingLink, setMeetingLink] = useState("");
  const [prepNotes, setPrepNotes] = useState("");
  const [meetError, setMeetError] = useState<string | null>(null);

  // Complete session modal state
  const [completeDialogOpen, setCompleteDialogOpen] = useState(false);
  const [completingSessionId, setCompletingSessionId] = useState<number | null>(null);
  const [completionNotes, setCompletionNotes] = useState("");

  // Reschedule modal state
  const [rescheduleDialogOpen, setRescheduleDialogOpen] = useState(false);
  const [targetSessionId, setTargetSessionId] = useState<number | null>(null);
  const [rescheduleDate, setRescheduleDate] = useState("");
  const [rescheduleReason, setRescheduleReason] = useState("");

  // History modal state
  const [historyDialogOpen, setHistoryDialogOpen] = useState(false);
  const [sessionHistoryList, setSessionHistoryList] = useState<any[]>([]);
  const [loadingHistory, setLoadingHistory] = useState(false);

  // Fetch real sessions
  const { data: sessionsList = [], isLoading, isError, error, refetch } = useQuery({
    queryKey: ["mentor-sessions", backendMentorId],
    queryFn: () => fetchMentorSessions(backendMentorId),
    enabled: !!backendMentorId,
    refetchInterval: 4000
  });

  // Fetch active mentees for scheduling
  const { data: mentees = [] } = useQuery<MentorStudent[]>({
    queryKey: ["mentor-students", backendMentorId],
    queryFn: () => fetchMentorStudents(backendMentorId),
    enabled: !!backendMentorId
  });

  // Schedule session mutation
  const scheduleMutation = useMutation({
    mutationFn: async () => {
      if (!selectedMentorshipId || !topic || !sessionDate) {
        throw new Error("Please select mentee, topic, and date/time");
      }

      const validation = validateGoogleMeetUrlFrontend(meetingLink);
      if (!validation.isValid) {
        throw new Error(validation.error || "Please provide a valid Google Meet link");
      }

      return scheduleSessionProposal({
        mentorship_id: Number(selectedMentorshipId),
        topic: topic.trim(),
        session_type: sessionType,
        agenda: agenda.trim() || undefined,
        session_date: sessionDate,
        duration: Number(duration) || 45,
        meeting_link: meetingLink.trim(),
        prep_notes: prepNotes.trim() || undefined,
        proposed_by_role: "MENTOR",
        proposed_by_id: user?.id
      });
    },
    onSuccess: () => {
      toast.success("Mentoring session proposal sent to mentee.");
      setIsDialogOpen(false);
      setTopic("");
      setAgenda("");
      setSessionDate("");
      setMeetingLink("");
      setPrepNotes("");
      setSelectedMentorshipId("");
      setMeetError(null);
      queryClient.invalidateQueries({ queryKey: ["mentor-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["mentor-dashboard"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to schedule session");
    }
  });

  // Complete session mutation
  const completeMutation = useMutation({
    mutationFn: async () => {
      if (!completingSessionId) throw new Error("No session selected");
      return completeSession(completingSessionId, completionNotes.trim() || undefined, user?.id, "MENTOR");
    },
    onSuccess: () => {
      toast.success("Session marked as completed! Mentorship journey updated.");
      setCompleteDialogOpen(false);
      setCompletingSessionId(null);
      setCompletionNotes("");
      queryClient.invalidateQueries({ queryKey: ["mentor-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["mentor-dashboard"] });
      queryClient.invalidateQueries({ queryKey: ["student-journey"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to complete session");
    }
  });

  // Respond to student proposal
  const respondMutation = useMutation({
    mutationFn: ({ id, action }: { id: number; action: "CONFIRM" | "DECLINE" }) =>
      respondToSessionProposal(id, action, user?.id),
    onSuccess: (_, { action }) => {
      toast.success(`Session proposal ${action.toLowerCase()}ed.`);
      queryClient.invalidateQueries({ queryKey: ["mentor-sessions"] });
      queryClient.invalidateQueries({ queryKey: ["mentor-dashboard"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to respond to proposal");
    }
  });

  // Reschedule
  const rescheduleMutation = useMutation({
    mutationFn: async () => {
      if (!targetSessionId || !rescheduleDate) throw new Error("Please select a new date and time");
      return rescheduleSession(targetSessionId, rescheduleDate, rescheduleReason, user?.id, "MENTOR");
    },
    onSuccess: () => {
      toast.success("Reschedule request submitted to mentee.");
      setRescheduleDialogOpen(false);
      setTargetSessionId(null);
      setRescheduleDate("");
      setRescheduleReason("");
      queryClient.invalidateQueries({ queryKey: ["mentor-sessions"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to reschedule session");
    }
  });

  // Cancel
  const cancelMutation = useMutation({
    mutationFn: (id: number) => cancelSession(id, "Cancelled by mentor", user?.id, "MENTOR"),
    onSuccess: () => {
      toast.success("Session cancelled.");
      queryClient.invalidateQueries({ queryKey: ["mentor-sessions"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to cancel session");
    }
  });

  // Audit trail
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

  // Group sessions
  const pendingProposals = sessionsList.filter(
    (s: any) => s.status === "PENDING" || s.status === "RESCHEDULED"
  );
  const confirmedSessions = sessionsList.filter(
    (s: any) => s.status === "CONFIRMED" || s.status === "SCHEDULED"
  );
  const completedOrCancelled = sessionsList.filter(
    (s: any) => s.status === "COMPLETED" || s.status === "CANCELLED" || s.status === "DECLINED"
  );

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Sessions"
          description="Manage real 1-on-1 mentoring sessions with your assigned students from MySQL."
        />
        {mentees.length > 0 && (
          <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
            <DialogTrigger asChild>
              <Button className="shrink-0 gap-1.5 shadow-sm">
                <Plus className="size-4" /> Schedule Session
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Schedule a Mentoring Session</DialogTitle>
                <DialogDescription>
                  Propose a new 1-on-1 session with an assigned mentee.
                </DialogDescription>
              </DialogHeader>
              <div className="space-y-3.5 py-2 text-sm">
                <div>
                  <Label className="mb-1 block">Select Student Mentee *</Label>
                  <select
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={selectedMentorshipId}
                    onChange={(e) => setSelectedMentorshipId(Number(e.target.value))}
                  >
                    <option value="">-- Choose active mentee --</option>
                    {mentees.map((m) => (
                      <option key={m.mentorship_id} value={m.mentorship_id}>
                        {m.student_name} ({m.careerGoal || "Mentee"})
                      </option>
                    ))}
                  </select>
                </div>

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
                  <Label className="mb-1 block">Topic / Title *</Label>
                  <Input
                    placeholder="e.g. Portfolio Review, Architecture Deep Dive, Mock Interview Prep"
                    value={topic}
                    onChange={(e) => setTopic(e.target.value)}
                  />
                </div>

                <div>
                  <Label className="mb-1 block">Discussion Agenda</Label>
                  <Textarea
                    placeholder="Detailed topics and review items to discuss..."
                    value={agenda}
                    onChange={(e) => setAgenda(e.target.value)}
                    rows={2}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="mb-1 block">Date & Time *</Label>
                    <Input
                      type="datetime-local"
                      value={sessionDate}
                      onChange={(e) => setSessionDate(e.target.value)}
                    />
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
                </div>

                {/* Google Meet Validation */}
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
                  />
                  {meetError ? (
                    <p className="text-xs text-destructive mt-1 flex items-center gap-1">
                      <AlertTriangle className="size-3" /> {meetError}
                    </p>
                  ) : (
                    <p className="text-[11px] text-muted-foreground mt-1">
                      Provide a verified meeting link created via Google Meet or Google Calendar.
                    </p>
                  )}
                </div>

                <div>
                  <Label className="mb-1 block">Preparation Notes for Student</Label>
                  <Input
                    placeholder="e.g. Please bring your latest resume and GitHub link"
                    value={prepNotes}
                    onChange={(e) => setPrepNotes(e.target.value)}
                  />
                </div>
              </div>

              <DialogFooter className="pt-2">
                <Button variant="outline" onClick={() => setIsDialogOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => scheduleMutation.mutate()}
                  disabled={scheduleMutation.isPending || !!meetError || !selectedMentorshipId || !topic || !sessionDate}
                >
                  {scheduleMutation.isPending ? <Loader2 className="size-4 animate-spin" /> : "Send Proposal"}
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground gap-2">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Loading sessions from MySQL...</span>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-card my-6">
          <AlertCircle className="size-10 text-destructive mb-2" />
          <h3 className="font-semibold">Unable to load sessions</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {error instanceof Error ? error.message : "Error connecting to backend."}
          </p>
          <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-4 gap-1.5">
            <RefreshCw className="size-3.5" /> Retry
          </Button>
        </div>
      ) : (
        <Tabs defaultValue="confirmed" className="mt-6">
          <TabsList>
            <TabsTrigger value="confirmed">
              Confirmed ({confirmedSessions.length})
            </TabsTrigger>
            <TabsTrigger value="proposals" className="gap-1.5">
              Proposals & Reschedules ({pendingProposals.length})
              {pendingProposals.length > 0 && (
                <span className="size-2 rounded-full bg-amber-500 shrink-0" />
              )}
            </TabsTrigger>
            <TabsTrigger value="previous">
              Previous / Completed ({completedOrCancelled.length})
            </TabsTrigger>
          </TabsList>

          {/* 1. CONFIRMED */}
          <TabsContent value="confirmed" className="mt-6 space-y-4">
            {confirmedSessions.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {confirmedSessions.map((session: any) => (
                  <Card key={session.id} className="surface-card border shadow-xs hover:border-primary/40 transition-colors">
                    <CardHeader className="pb-2">
                      <div className="flex items-start justify-between gap-2">
                        <div>
                          <CardTitle className="text-sm font-semibold">{session.topic}</CardTitle>
                          <CardDescription className="text-xs text-primary font-medium mt-0.5">
                            Student: {session.student_name}
                          </CardDescription>
                        </div>
                        <Badge className="bg-emerald-500/10 text-emerald-600 border-emerald-500/20 text-xs">
                          {session.status}
                        </Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="space-y-3 text-xs">
                      {session.agenda && (
                        <p className="text-muted-foreground bg-muted/40 p-2 rounded-md">
                          <strong>Agenda:</strong> {session.agenda}
                        </p>
                      )}

                      <div className="space-y-1.5 text-muted-foreground pt-1">
                        <div className="flex items-center gap-1.5 text-foreground font-medium">
                          <Clock className="size-3.5 text-primary" />
                          <span>{formatDate(session.session_date)} ({session.duration} mins)</span>
                        </div>
                      </div>

                      <div className="flex flex-wrap gap-2 pt-2 border-t">
                        {session.meeting_link && (
                          <Button size="sm" className="flex-1 text-xs gap-1" asChild>
                            <a href={session.meeting_link} target="_blank" rel="noopener noreferrer">
                              <ExternalLink className="size-3" /> Join Meet
                            </a>
                          </Button>
                        )}
                        <Button
                          size="sm"
                          variant="default"
                          className="bg-emerald-600 hover:bg-emerald-700 text-white text-xs"
                          onClick={() => {
                            setCompletingSessionId(session.id);
                            setCompletionNotes("");
                            setCompleteDialogOpen(true);
                          }}
                        >
                          <CheckCircle2 className="size-3.5 mr-1" /> Complete
                        </Button>
                        <Button
                          size="sm"
                          variant="outline"
                          className="text-xs"
                          onClick={() => {
                            setTargetSessionId(session.id);
                            setRescheduleDialogOpen(true);
                          }}
                        >
                          Reschedule
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => handleOpenHistory(session.id)}
                          title="Audit Trail"
                        >
                          <History className="size-3.5" />
                        </Button>
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-destructive text-xs hover:bg-destructive/10"
                          onClick={() => cancelMutation.mutate(session.id)}
                        >
                          Cancel
                        </Button>
                      </div>
                    </CardContent>
                  </Card>
                ))}
              </div>
            ) : (
              <Card className="surface-card py-12 text-center text-muted-foreground">
                <CalendarDays className="size-10 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm font-semibold text-foreground">No upcoming confirmed sessions</p>
                <p className="text-xs text-muted-foreground mt-0.5 max-w-sm mx-auto">
                  Click &ldquo;Schedule Session&rdquo; above to propose a meeting with one of your mentees.
                </p>
              </Card>
            )}
          </TabsContent>

          {/* 2. PENDING PROPOSALS */}
          <TabsContent value="proposals" className="mt-6 space-y-4">
            {pendingProposals.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2">
                {pendingProposals.map((s: any) => {
                  const isProposedByMe = s.proposed_by_role === "MENTOR";

                  return (
                    <Card key={s.id} className="surface-card border-amber-500/30 bg-amber-500/5 shadow-xs">
                      <CardContent className="p-5">
                        <div className="flex items-start justify-between gap-3">
                          <div>
                            <Badge variant="outline" className="text-amber-600 border-amber-500/30 bg-amber-50 text-[10px] mb-1">
                              {s.status === "RESCHEDULED" ? "Reschedule Proposed" : "Pending Confirmation"}
                            </Badge>
                            <h4 className="font-semibold text-foreground text-sm">{s.topic}</h4>
                            <p className="text-xs text-muted-foreground">Student: {s.student_name}</p>
                          </div>
                          <Badge variant="secondary" className="text-[10px]">
                            {isProposedByMe ? "Proposed by You" : "Proposed by Student"}
                          </Badge>
                        </div>

                        {s.agenda && (
                          <p className="mt-2.5 text-xs text-muted-foreground">
                            <strong>Agenda:</strong> {s.agenda}
                          </p>
                        )}

                        {s.reschedule_reason && (
                          <p className="mt-1.5 text-xs text-amber-700 bg-amber-100/50 p-2 rounded">
                            <strong>Reschedule Note:</strong> {s.reschedule_reason}
                          </p>
                        )}

                        <div className="mt-3 grid grid-cols-2 gap-2 text-xs text-muted-foreground border-t border-border pt-2.5">
                          <div>
                            <span className="block font-medium text-foreground">Proposed Time</span>
                            <span>{formatDate(s.session_date)}</span>
                          </div>
                          <div>
                            <span className="block font-medium text-foreground">Duration</span>
                            <span>{s.duration} mins</span>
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
                              <span>Awaiting student confirmation</span>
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
              <Card className="surface-card py-10 text-center text-xs text-muted-foreground">
                <Clock className="size-8 mx-auto text-muted-foreground/40 mb-2" />
                <p className="text-sm font-semibold text-foreground">No pending proposals</p>
                <p className="text-xs text-muted-foreground mt-0.5">
                  All mentoring session proposals have been resolved.
                </p>
              </Card>
            )}
          </TabsContent>

          {/* 3. PREVIOUS */}
          <TabsContent value="previous" className="mt-6 space-y-4">
            {completedOrCancelled.length > 0 ? (
              <div className="grid gap-4 md:grid-cols-2 lg:grid-cols-3">
                {completedOrCancelled.map((session: any) => (
                  <Card key={session.id} className="surface-card opacity-80">
                    <CardHeader className="pb-2">
                      <div className="flex justify-between items-start">
                        <div>
                          <CardTitle className="text-sm">{session.topic}</CardTitle>
                          <CardDescription className="text-xs">{session.student_name}</CardDescription>
                        </div>
                        <Badge variant="outline" className="text-xs">{session.status}</Badge>
                      </div>
                    </CardHeader>
                    <CardContent className="text-xs text-muted-foreground space-y-2">
                      <p>{formatDate(session.session_date)} ({session.duration} mins)</p>
                      <div className="pt-2 border-t flex justify-end">
                        <Button
                          size="sm"
                          variant="ghost"
                          className="text-xs h-7 gap-1"
                          onClick={() => handleOpenHistory(session.id)}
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
                No past sessions recorded yet.
              </Card>
            )}
          </TabsContent>
        </Tabs>
      )}

      {/* RESCHEDULE MODAL */}
      <Dialog open={rescheduleDialogOpen} onOpenChange={setRescheduleDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Reschedule Mentoring Session</DialogTitle>
            <DialogDescription>
              Propose an alternative time for this mentoring session. Your mentee will receive an email and in-app notification.
            </DialogDescription>
          </DialogHeader>
          <div className="space-y-3 py-2 text-sm">
            <div>
              <Label className="mb-1 block">New Date & Time *</Label>
              <Input
                type="datetime-local"
                value={rescheduleDate}
                onChange={(e) => setRescheduleDate(e.target.value)}
              />
            </div>
            <div>
              <Label className="mb-1 block">Reason for Rescheduling</Label>
              <Textarea
                placeholder="Explain the reason for proposing a new time..."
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

      {/* COMPLETE SESSION MODAL */}
      <Dialog open={completeDialogOpen} onOpenChange={setCompleteDialogOpen}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-emerald-600">
              <CheckCircle2 className="size-5" /> Mark Session as Completed
            </DialogTitle>
            <DialogDescription>
              Record completion notes and takeaways. This will update the student's Mentorship Journey progress in the database.
            </DialogDescription>
          </DialogHeader>

          <div className="space-y-3 py-2 text-sm">
            <div>
              <Label className="mb-1 block font-medium">Completion Notes & Discussion Summary</Label>
              <Textarea
                placeholder="e.g. Discussed system architecture, reviewed resume formatting, gave action items for next week..."
                value={completionNotes}
                onChange={(e) => setCompletionNotes(e.target.value)}
                rows={4}
                className="text-sm"
              />
            </div>
            <p className="text-xs text-muted-foreground">
              These notes will be preserved as evidence in the student's Mentorship Journey milestone timeline.
            </p>
          </div>

          <DialogFooter className="mt-2">
            <Button variant="outline" onClick={() => setCompleteDialogOpen(false)} disabled={completeMutation.isPending}>
              Cancel
            </Button>
            <Button
              onClick={() => completeMutation.mutate()}
              disabled={completeMutation.isPending}
              className="bg-emerald-600 hover:bg-emerald-700 text-white"
            >
              {completeMutation.isPending ? <Loader2 className="size-4 animate-spin mr-1.5" /> : <CheckCircle2 className="size-4 mr-1.5" />}
              Confirm Completion
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default MentorSessions;
