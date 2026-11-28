import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Slider } from "@/components/ui/slider";
import { Textarea } from "@/components/ui/textarea";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
  DialogTrigger
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/common/PageHeader";
import { formatDate } from "@/utils/format";
import {
  ClipboardCheck,
  Loader2,
  AlertCircle,
  RefreshCw,
  Plus,
  Send,
  Video,
  Clock,
  Target,
  CheckCircle2,
  FileText,
  ArrowLeft
} from "lucide-react";
import { toast } from "sonner";
import {
  fetchMentorInterviews,
  fetchMentorStudents,
  type MentorInterview,
  type MentorStudent
} from "@/services/mentorDashboardService";
import {
  inviteStudentToMockInterview,
  getInterviewReport,
  submitMentorInterviewReview,
  getInterviewTranscripts
} from "@/services/communicationService";
import { LiveInterviewRoom } from "@/components/interview/LiveInterviewRoom";

export const Route = createFileRoute("/mentor/interviews")({
  head: () => ({
    meta: [
      { title: "Mock Interview Management — CareerBridge" },
      {
        name: "description",
        content: "Invite students to mock interviews, review actual transcripts, and publish evidence-based evaluations."
      },
      { property: "og:title", content: "Mock Interview Management — CareerBridge" },
      { property: "og:description", content: "Evaluate student mock interviews with evidence-based metrics." }
    ]
  }),
  component: MentorInterviews
});

const interviewTypes = ["Technical", "System Design", "Behavioral", "HR", "Mixed"];

function MentorInterviews() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const backendMentorId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  // Live room active state
  const [activeLiveInterviewId, setActiveLiveInterviewId] = useState<number | null>(null);

  // Invitation modal state
  const [inviteModalOpen, setInviteModalOpen] = useState(false);
  const [selectedStudentId, setSelectedStudentId] = useState<number | "">("");
  const [interviewTitle, setInterviewTitle] = useState("");
  const [inviteType, setInviteType] = useState("Technical");
  const [targetRole, setTargetRole] = useState("");
  const [scheduledDate, setScheduledDate] = useState("");
  const [durationMins, setDurationMins] = useState("45");
  const [instructions, setInstructions] = useState("");

  // Review & Evaluation state (4 categories, 25 marks each = 100 total)
  const [selectedInterviewId, setSelectedInterviewId] = useState<number | null>(null);
  const [techScore, setTechScore] = useState(20);
  const [commScore, setCommScore] = useState(20);
  const [probScore, setProbScore] = useState(20);
  const [confScore, setConfScore] = useState(20);
  const [feedback, setFeedback] = useState("");
  const [actionTitle, setActionTitle] = useState("");
  const [actionDescription, setActionDescription] = useState("");
  const [actionDueDate, setActionDueDate] = useState("");
  const [actionItemsList, setActionItemsList] = useState<
    Array<{ title: string; description?: string; due_date?: string }>
  >([]);

  const overallScore = Math.min(100, Math.max(0, techScore + commScore + probScore + confScore));

  // Fetch interviews
  const {
    data: interviews = [],
    isLoading,
    isError,
    error,
    refetch
  } = useQuery<MentorInterview[]>({
    queryKey: ["mentor-interviews", backendMentorId],
    queryFn: () => fetchMentorInterviews(backendMentorId),
    enabled: !!backendMentorId,
    refetchInterval: 4000
  });

  // Fetch mentees for invitation
  const { data: mentees = [] } = useQuery<MentorStudent[]>({
    queryKey: ["mentor-students", backendMentorId],
    queryFn: () => fetchMentorStudents(backendMentorId),
    enabled: !!backendMentorId
  });

  const selectedInterview =
    interviews.find((i) => i.id === selectedInterviewId) || interviews[0] || null;

  // Fetch report for selected interview
  const { data: reportData } = useQuery({
    queryKey: ["interview-report", selectedInterview?.id],
    queryFn: () => getInterviewReport(selectedInterview!.id),
    enabled: Boolean(selectedInterview?.id)
  });

  // Fetch verbatim transcript for selected interview
  const { data: transcriptsList = [] } = useQuery({
    queryKey: ["interview-transcripts", selectedInterview?.id],
    queryFn: () => getInterviewTranscripts(selectedInterview!.id),
    enabled: Boolean(selectedInterview?.id)
  });

  // Send invitation mutation
  const inviteMutation = useMutation({
    mutationFn: async () => {
      if (!selectedStudentId || !targetRole.trim() || !scheduledDate) {
        throw new Error("Please select a student, target role, and date/time.");
      }
      return inviteStudentToMockInterview(backendMentorId, {
        student_id: Number(selectedStudentId),
        title: interviewTitle.trim() || `${inviteType} Mock Interview`,
        interview_type: inviteType,
        target_role: targetRole.trim(),
        scheduled_date: scheduledDate,
        duration_minutes: Number(durationMins) || 45,
        preparation_instructions: instructions.trim() || undefined
      });
    },
    onSuccess: () => {
      toast.success("Mock interview invitation allocated and sent to student.");
      setInviteModalOpen(false);
      setSelectedStudentId("");
      setInterviewTitle("");
      setTargetRole("");
      setScheduledDate("");
      setInstructions("");
      queryClient.invalidateQueries({ queryKey: ["mentor-interviews"] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to send invitation.");
    }
  });

  // Publish evaluation mutation (Technical 25, Comm 25, Prob 25, Conf 25 = 100)
  const publishMutation = useMutation({
    mutationFn: async () => {
      if (!selectedInterview) throw new Error("Select an interview to evaluate");
      if (
        techScore < 0 || techScore > 25 ||
        commScore < 0 || commScore > 25 ||
        probScore < 0 || probScore > 25 ||
        confScore < 0 || confScore > 25
      ) {
        throw new Error("Each individual score must be between 0 and 25 marks.");
      }
      if (feedback.trim().length < 5) {
        throw new Error("Please write feedback comments for the student.");
      }
      return submitMentorInterviewReview(selectedInterview.id, {
        mentorId: backendMentorId,
        score: overallScore,
        technical_score: techScore,
        communication_score: commScore,
        problem_solving_score: probScore,
        confidence_score: confScore,
        feedback: feedback.trim(),
        action_items: actionItemsList
      });
    },
    onSuccess: () => {
      toast.success("Interview evaluation published to the student successfully!");
      setFeedback("");
      setActionItemsList([]);
      queryClient.invalidateQueries({ queryKey: ["mentor-interviews"] });
      queryClient.invalidateQueries({ queryKey: ["interview-report", selectedInterview?.id] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to publish evaluation");
    }
  });

  const handleAddActionItem = () => {
    if (!actionTitle.trim()) {
      toast.error("Please enter action item title");
      return;
    }
    setActionItemsList((prev) => [
      ...prev,
      {
        title: actionTitle.trim(),
        description: actionDescription.trim() || undefined,
        due_date: actionDueDate || undefined
      }
    ]);
    setActionTitle("");
    setActionDescription("");
    setActionDueDate("");
  };

  // Helper to map status to clean display
  const getStatusDisplay = (status: string) => {
    const s = (status || "").toUpperCase();
    if (s === "INVITED") return { label: "Pending", variant: "outline" as const, color: "text-amber-600 border-amber-400 bg-amber-500/10" };
    if (s === "ACCEPTED" || s === "SCHEDULED") return { label: "Accepted", variant: "default" as const, color: "text-emerald-700 border-emerald-400 bg-emerald-500/10" };
    if (s === "DECLINED" || s === "REJECTED") return { label: "Rejected", variant: "destructive" as const, color: "text-red-700 border-red-400 bg-red-500/10" };
    if (s === "IN_PROGRESS") return { label: "In Progress", variant: "default" as const, color: "text-blue-700 border-blue-400 bg-blue-500/10" };
    if (s === "COMPLETED") return { label: "Completed", variant: "secondary" as const, color: "text-slate-700 border-slate-300 bg-slate-100" };
    return { label: status, variant: "outline" as const, color: "" };
  };

  // If Mentor is inside the live interview room
  if (activeLiveInterviewId) {
    return (
      <div className="space-y-4">
        <div className="flex items-center justify-between">
          <Button
            variant="ghost"
            size="sm"
            onClick={() => {
              setActiveLiveInterviewId(null);
              queryClient.invalidateQueries({ queryKey: ["mentor-interviews"] });
              queryClient.invalidateQueries({ queryKey: ["interview-report", activeLiveInterviewId] });
              queryClient.invalidateQueries({ queryKey: ["interview-transcripts", activeLiveInterviewId] });
            }}
            className="gap-1.5"
          >
            <ArrowLeft className="size-4" /> Exit Live Room to Evaluation & Reports
          </Button>
          <span className="text-xs text-muted-foreground font-mono">
            Live Session #{activeLiveInterviewId}
          </span>
        </div>
        <LiveInterviewRoom role="MENTOR" interviewId={activeLiveInterviewId ?? undefined} />
      </div>
    );
  }

  return (
    <>
      <div className="flex flex-col sm:flex-row sm:items-center sm:justify-between gap-4">
        <PageHeader
          title="Live Mock Interviews"
          description="Allocate mock interviews to assigned mentees, conduct live sessions, review actual transcripts, and assign 100-mark rubric evaluations."
        />

        {mentees.length > 0 && (
          <Dialog open={inviteModalOpen} onOpenChange={setInviteModalOpen}>
            <DialogTrigger asChild>
              <Button className="gap-1.5 shrink-0 shadow-sm">
                <Plus className="size-4" /> Allocate Mock Interview
              </Button>
            </DialogTrigger>
            <DialogContent className="sm:max-w-lg">
              <DialogHeader>
                <DialogTitle>Allocate Mock Interview</DialogTitle>
                <DialogDescription>
                  Schedule a private live mock interview session for one of your assigned mentees.
                </DialogDescription>
              </DialogHeader>

              <div className="space-y-3.5 py-2 text-sm">
                <div>
                  <Label className="mb-1 block">Select Assigned Student *</Label>
                  <select
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                    value={selectedStudentId}
                    onChange={(e) => setSelectedStudentId(Number(e.target.value))}
                  >
                    <option value="">-- Choose active assigned student --</option>
                    {mentees.map((m) => (
                      <option key={m.student_id} value={m.student_id}>
                        {m.student_name} ({m.careerGoal || "Mentee"})
                      </option>
                    ))}
                  </select>
                </div>

                <div>
                  <Label className="mb-1 block">Interview Title</Label>
                  <Input
                    placeholder="e.g. Cloud Architecture & Scalability Mock Interview"
                    value={interviewTitle}
                    onChange={(e) => setInterviewTitle(e.target.value)}
                  />
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="mb-1 block">Interview Type</Label>
                    <select
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={inviteType}
                      onChange={(e) => setInviteType(e.target.value)}
                    >
                      {interviewTypes.map((t) => (
                        <option key={t} value={t}>
                          {t}
                        </option>
                      ))}
                    </select>
                  </div>
                  <div>
                    <Label className="mb-1 block">Target Role *</Label>
                    <Input
                      placeholder="e.g. Cloud Engineer"
                      value={targetRole}
                      onChange={(e) => setTargetRole(e.target.value)}
                    />
                  </div>
                </div>

                <div className="grid grid-cols-2 gap-3">
                  <div>
                    <Label className="mb-1 block">Date & Time *</Label>
                    <Input
                      type="datetime-local"
                      value={scheduledDate}
                      onChange={(e) => setScheduledDate(e.target.value)}
                    />
                  </div>
                  <div>
                    <Label className="mb-1 block">Duration</Label>
                    <select
                      className="w-full rounded-md border border-input bg-background px-3 py-2 text-sm"
                      value={durationMins}
                      onChange={(e) => setDurationMins(e.target.value)}
                    >
                      <option value="30">30 minutes</option>
                      <option value="45">45 minutes</option>
                      <option value="60">60 minutes</option>
                    </select>
                  </div>
                </div>

                <div>
                  <Label className="mb-1 block">Description / Preparation Instructions</Label>
                  <Textarea
                    placeholder="Provide any context or preparation guidance for the student..."
                    rows={3}
                    value={instructions}
                    onChange={(e) => setInstructions(e.target.value)}
                  />
                </div>
              </div>

              <DialogFooter>
                <Button variant="outline" onClick={() => setInviteModalOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => inviteMutation.mutate()}
                  disabled={
                    inviteMutation.isPending || !selectedStudentId || !targetRole.trim() || !scheduledDate
                  }
                  className="gap-1.5"
                >
                  {inviteMutation.isPending ? (
                    <Loader2 className="size-4 animate-spin" />
                  ) : (
                    <Send className="size-3.5" />
                  )}
                  Save & Notify Student
                </Button>
              </DialogFooter>
            </DialogContent>
          </Dialog>
        )}
      </div>

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground gap-2">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Loading interview sessions...</span>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-card my-6">
          <AlertCircle className="size-10 text-destructive mb-2" />
          <h3 className="font-semibold">Unable to load interviews</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {error instanceof Error ? error.message : "Error connecting to backend."}
          </p>
          <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-4 gap-1.5">
            <RefreshCw className="size-3.5" /> Retry
          </Button>
        </div>
      ) : interviews.length > 0 ? (
        <div className="grid gap-6 lg:grid-cols-[320px_1fr] mt-6">
          {/* Left Column: List of interviews */}
          <Card className="surface-card border shadow-xs h-fit">
            <CardHeader className="border-b pb-3">
              <CardTitle className="text-sm font-semibold flex items-center gap-2">
                <ClipboardCheck className="size-4 text-primary" /> Interview Sessions ({interviews.length})
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-2 p-2">
              {interviews.map((i) => {
                const isSelected = selectedInterview?.id === i.id;
                const statusMeta = getStatusDisplay(i.status);
                return (
                  <div
                    key={i.id}
                    onClick={() => setSelectedInterviewId(i.id)}
                    className={`cursor-pointer rounded-xl border p-3 transition-all ${
                      isSelected
                        ? "border-primary bg-primary/5 shadow-xs"
                        : "border-border hover:bg-muted/30"
                    }`}
                  >
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-sm text-foreground truncate">{i.student_name}</p>
                      <Badge variant="outline" className={`text-[10px] font-semibold ${statusMeta.color}`}>
                        {statusMeta.label}
                      </Badge>
                    </div>
                    <p className="text-xs text-muted-foreground mt-1 truncate">
                      {i.title || `${i.interview_type} · ${i.target_role}`}
                    </p>
                    <p className="text-[10px] text-muted-foreground/75 mt-0.5">
                      {formatDate(i.scheduled_date)}
                    </p>
                  </div>
                );
              })}
            </CardContent>
          </Card>

          {/* Right Column: Detailed Evidence Review, Live Call & Rubric Scoring */}
          {selectedInterview ? (
            <div className="space-y-6">
              {/* Interview Overview Card */}
              <Card className="surface-card border shadow-xs">
                <CardHeader className="border-b pb-3">
                  <div className="flex flex-wrap items-center justify-between gap-3">
                    <div>
                      <CardTitle className="text-base font-semibold">
                        {selectedInterview.title || `${selectedInterview.interview_type} Mock Interview`}
                      </CardTitle>
                      <CardDescription className="text-xs text-muted-foreground mt-0.5">
                        Student: <strong>{selectedInterview.student_name}</strong> · Target Role:{" "}
                        <strong>{selectedInterview.target_role}</strong> · Scheduled:{" "}
                        {formatDate(selectedInterview.scheduled_date)}
                      </CardDescription>
                    </div>

                    <div className="flex items-center gap-2">
                      <Badge
                        variant="outline"
                        className={`text-xs font-semibold ${getStatusDisplay(selectedInterview.status).color}`}
                      >
                        Status: {getStatusDisplay(selectedInterview.status).label}
                      </Badge>

                      {/* Join Interview Option */}
                      {(selectedInterview.status === "ACCEPTED" ||
                        selectedInterview.status === "IN_PROGRESS" ||
                        selectedInterview.status === "SCHEDULED") && (
                        <Button
                          size="sm"
                          className="gap-1.5 bg-emerald-600 hover:bg-emerald-700 text-white shadow-xs"
                          onClick={() => setActiveLiveInterviewId(selectedInterview.id)}
                        >
                          <Video className="size-3.5" /> Join Live Interview
                        </Button>
                      )}
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-4">
                  {/* Real Transcript Section */}
                  <div>
                    <div className="flex items-center justify-between mb-2">
                      <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground flex items-center gap-1.5">
                        <FileText className="size-3.5 text-primary" /> Actual Spoken Conversation Transcript
                      </h4>
                      <Badge variant="outline" className="text-[10px]">
                        {transcriptsList.length} Recorded Utterances
                      </Badge>
                    </div>

                    {transcriptsList.length > 0 ? (
                      <div className="rounded-xl border bg-muted/20 p-3 max-h-56 overflow-y-auto space-y-2 text-xs">
                        {transcriptsList.map((t: any) => {
                          const isMentor = t.speaker_role === "MENTOR";
                          return (
                            <div key={t.id} className="flex gap-2.5">
                              <span className="font-mono text-[10px] text-muted-foreground shrink-0 mt-0.5">
                                {Math.floor(t.timestamp_seconds / 60)}:
                                {(t.timestamp_seconds % 60).toString().padStart(2, "0")}
                              </span>
                              <span
                                className={`font-semibold shrink-0 ${
                                  isMentor ? "text-primary" : "text-emerald-700 dark:text-emerald-400"
                                }`}
                              >
                                {t.speaker_name} ({isMentor ? "Mentor" : "Student"}):
                              </span>
                              <span className="text-foreground/90">{t.text}</span>
                            </div>
                          );
                        })}
                      </div>
                    ) : (
                      <div className="rounded-xl border border-dashed p-4 text-center text-xs text-muted-foreground">
                        No transcript recorded yet for this session. Join the live interview to capture speech.
                      </div>
                    )}
                  </div>
                </CardContent>
              </Card>

              {/* Mentor 100-Mark Rubric Evaluation Form */}
              <Card className="surface-card border shadow-xs">
                <CardHeader className="border-b pb-3">
                  <div className="flex items-center justify-between">
                    <div>
                      <CardTitle className="text-base font-semibold">
                        Manual Mentor Evaluation Rubric
                      </CardTitle>
                      <CardDescription className="text-xs">
                        Allocate marks out of 25 across each of the 4 key categories (Total: 100 marks).
                      </CardDescription>
                    </div>
                    <div className="text-right">
                      <span className="text-[10px] uppercase text-muted-foreground block font-semibold">
                        Total Score
                      </span>
                      <span className="text-2xl font-extrabold text-primary">{overallScore} / 100</span>
                    </div>
                  </div>
                </CardHeader>

                <CardContent className="pt-4 space-y-5">
                  {/* 4 Rubric Categories: 25 marks each */}
                  <div className="grid gap-3.5 sm:grid-cols-2 lg:grid-cols-4">
                    {/* 1. Technical Knowledge */}
                    <div className="space-y-2 border p-3.5 rounded-xl bg-card shadow-2xs">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground">Technical Knowledge</span>
                        <span className="font-bold text-primary text-sm">{techScore} / 25</span>
                      </div>
                      <Slider
                        value={[techScore]}
                        onValueChange={([v]) => setTechScore(v)}
                        max={25}
                        min={0}
                        step={1}
                      />
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>0</span>
                        <span>25 marks</span>
                      </div>
                    </div>

                    {/* 2. Communication */}
                    <div className="space-y-2 border p-3.5 rounded-xl bg-card shadow-2xs">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground">Communication</span>
                        <span className="font-bold text-primary text-sm">{commScore} / 25</span>
                      </div>
                      <Slider
                        value={[commScore]}
                        onValueChange={([v]) => setCommScore(v)}
                        max={25}
                        min={0}
                        step={1}
                      />
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>0</span>
                        <span>25 marks</span>
                      </div>
                    </div>

                    {/* 3. Problem Solving */}
                    <div className="space-y-2 border p-3.5 rounded-xl bg-card shadow-2xs">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground">Problem Solving</span>
                        <span className="font-bold text-primary text-sm">{probScore} / 25</span>
                      </div>
                      <Slider
                        value={[probScore]}
                        onValueChange={([v]) => setProbScore(v)}
                        max={25}
                        min={0}
                        step={1}
                      />
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>0</span>
                        <span>25 marks</span>
                      </div>
                    </div>

                    {/* 4. Confidence */}
                    <div className="space-y-2 border p-3.5 rounded-xl bg-card shadow-2xs">
                      <div className="flex justify-between items-center text-xs">
                        <span className="font-semibold text-foreground">Confidence</span>
                        <span className="font-bold text-primary text-sm">{confScore} / 25</span>
                      </div>
                      <Slider
                        value={[confScore]}
                        onValueChange={([v]) => setConfScore(v)}
                        max={25}
                        min={0}
                        step={1}
                      />
                      <div className="flex justify-between text-[10px] text-muted-foreground">
                        <span>0</span>
                        <span>25 marks</span>
                      </div>
                    </div>
                  </div>

                  {/* Mentor Written Feedback */}
                  <div>
                    <Label className="mb-1 block text-xs font-semibold">
                      Mentor Written Feedback & Recommendations *
                    </Label>
                    <Textarea
                      placeholder="Write your constructive feedback, observations on strengths and areas of improvement..."
                      rows={4}
                      value={feedback}
                      onChange={(e) => setFeedback(e.target.value)}
                    />
                  </div>

                  {/* Action Items for Mentorship Tracker */}
                  <div className="border-t pt-3 space-y-2">
                    <Label className="block text-xs font-semibold flex items-center gap-1.5">
                      <Target className="size-3.5 text-primary" /> Assign Action Items for Candidate
                    </Label>

                    <div className="flex flex-col sm:flex-row gap-2">
                      <Input
                        placeholder="Action item title (e.g. Practice AWS IAM policy least-privilege principles)..."
                        value={actionTitle}
                        onChange={(e) => setActionTitle(e.target.value)}
                        className="text-xs"
                      />
                      <Input
                        type="date"
                        value={actionDueDate}
                        onChange={(e) => setActionDueDate(e.target.value)}
                        className="text-xs sm:w-40"
                      />
                      <Button
                        type="button"
                        size="sm"
                        variant="secondary"
                        onClick={handleAddActionItem}
                        className="shrink-0 text-xs"
                      >
                        Add Action
                      </Button>
                    </div>

                    {actionItemsList.length > 0 && (
                      <div className="space-y-1.5 mt-2">
                        {actionItemsList.map((a, idx) => (
                          <div
                            key={idx}
                            className="flex items-center justify-between p-2 rounded-lg border bg-muted/30 text-xs"
                          >
                            <span className="font-medium text-foreground">{a.title}</span>
                            {a.due_date && (
                              <span className="text-muted-foreground">Due: {a.due_date}</span>
                            )}
                          </div>
                        ))}
                      </div>
                    )}
                  </div>

                  <div className="pt-3 border-t flex items-center justify-between">
                    <p className="text-xs text-muted-foreground">
                      {selectedInterview.is_published
                        ? "Evaluation already published. You can update scores and republish."
                        : "Publishing makes the report and transcript immediately viewable by the student."}
                    </p>

                    <Button
                      onClick={() => publishMutation.mutate()}
                      disabled={publishMutation.isPending || feedback.trim().length < 5}
                      className="gap-1.5 shadow-sm"
                    >
                      {publishMutation.isPending ? (
                        <Loader2 className="size-4 animate-spin" />
                      ) : (
                        <CheckCircle2 className="size-4" />
                      )}
                      Publish Final Evaluation & Report
                    </Button>
                  </div>
                </CardContent>
              </Card>
            </div>
          ) : (
            <div className="flex items-center justify-center border rounded-2xl p-12 text-muted-foreground text-sm">
              Select an interview session from the list to view transcript and publish evaluation.
            </div>
          )}
        </div>
      ) : (
        <div className="text-center p-12 text-muted-foreground border border-dashed rounded-2xl bg-card my-6">
          <ClipboardCheck className="size-12 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="font-semibold text-foreground text-base">No mock interview sessions yet</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            Click &ldquo;Allocate Mock Interview&rdquo; above to schedule a practice interview round for
            your mentee.
          </p>
        </div>
      )}
    </>
  );
}

export default MentorInterviews;
