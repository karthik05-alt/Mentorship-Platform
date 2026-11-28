import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { PageHeader } from "@/components/common/PageHeader";
import { initials, formatDate } from "@/utils/format";
import {
  ArrowLeft,
  Loader2,
  Trophy,
  Quote,
  CheckCircle2,
  AlertCircle,
  FileText,
  Target,
  Clock,
  User,
  Briefcase
} from "lucide-react";
import { getStudentMockInterviews } from "@/services/studentDashboardService";
import { getInterviewReport, getInterviewTranscripts } from "@/services/communicationService";

export const Route = createFileRoute("/student/interviews/evaluation")({
  validateSearch: (search: Record<string, unknown>): { interviewId?: number } => ({
    interviewId: search.interviewId ? Number(search.interviewId) : undefined,
  }),
  head: () => ({
    meta: [
      { title: "Final Mock Interview Report — CareerBridge" },
      {
        name: "description",
        content: "View your verified mock interview evaluation, marks breakdown, mentor feedback, and verbatim conversation transcript.",
      },
      {
        property: "og:title",
        content: "Final Mock Interview Report — CareerBridge",
      },
      {
        property: "og:description",
        content: "Your official mock interview performance evaluation report.",
      },
    ],
  }),
  component: EvaluationPage,
});

function EvaluationPage() {
  const { user } = useAuth();
  const search = Route.useSearch();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";
  const [showFullTranscript, setShowFullTranscript] = useState(true);

  const { data: mockData, isLoading: loadingMockData } = useQuery({
    queryKey: ["student-mock-interviews", studentId],
    queryFn: () => getStudentMockInterviews(studentId),
    enabled: !!studentId,
  });

  const previousInterviews = mockData?.previous || [];
  const upcomingInterviews = mockData?.upcoming || [];
  const allInterviews = [...previousInterviews, ...upcomingInterviews];

  const currentInterview =
    (search.interviewId ? allInterviews.find((i) => i.id === search.interviewId) : null) ||
    previousInterviews[0] ||
    upcomingInterviews[0] ||
    null;

  // Fetch structured report
  const { data: reportContainer, isLoading: loadingReport } = useQuery({
    queryKey: ["interview-report", currentInterview?.id],
    queryFn: () => getInterviewReport(currentInterview!.id),
    enabled: Boolean(currentInterview?.id)
  });

  // Fetch full verbatim transcript
  const { data: transcriptsList = [] } = useQuery({
    queryKey: ["interview-transcripts", currentInterview?.id],
    queryFn: () => getInterviewTranscripts(currentInterview!.id),
    enabled: Boolean(currentInterview?.id)
  });

  if (loadingMockData || loadingReport) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Loading interview evaluation report...</span>
      </div>
    );
  }

  if (!currentInterview) {
    return (
      <div className="space-y-6">
        <PageHeader
          title="Interview Evaluation Report"
          description="View your completed mock interview marks and transcript."
          action={
            <Button variant="ghost" asChild>
              <Link to="/student/interviews">
                <ArrowLeft className="mr-1.5 size-4" /> Back to Interviews
              </Link>
            </Button>
          }
        />
        <Card className="surface-card max-w-xl mx-auto border shadow-xs">
          <CardContent className="py-12 text-center">
            <Trophy className="mx-auto size-12 text-muted-foreground/40 mb-3" />
            <h3 className="text-lg font-semibold text-foreground">No interview evaluation found</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-sm mx-auto">
              Once your mentor conducts and publishes your mock interview evaluation, your full report will appear here.
            </p>
            <Button className="mt-4" asChild>
              <Link to="/student/interviews">View Mock Interviews</Link>
            </Button>
          </CardContent>
        </Card>
      </div>
    );
  }

  const isPublished =
    Boolean(reportContainer?.isPublished) ||
    (currentInterview.score !== null && currentInterview.score !== undefined);

  // Scores from report or interview item (out of 25 each, total 100)
  const techScore = reportContainer?.technicalScore ?? currentInterview.technicalScore ?? null;
  const commScore = reportContainer?.communicationScore ?? currentInterview.communicationScore ?? null;
  const probScore = reportContainer?.problemSolvingScore ?? currentInterview.problemSolvingScore ?? null;
  const confScore = reportContainer?.confidenceScore ?? (currentInterview as any).confidenceScore ?? null;
  const overallScore = reportContainer?.score ?? currentInterview.score ?? null;

  const mentorName = reportContainer?.mentorName || currentInterview.mentor;
  const studentName = reportContainer?.studentName || user?.name || "Student";
  const interviewRole = reportContainer?.role || currentInterview.role;
  const interviewTitle = reportContainer?.title || currentInterview.title || `${currentInterview.type} Mock Interview`;
  const interviewDate = reportContainer?.scheduledDate || currentInterview.date;
  const mentorFeedback = reportContainer?.mentorFeedback || currentInterview.feedback;

  const rubricItems = [
    {
      category: "Technical Knowledge",
      score: techScore,
      max: 25,
      description: "Depth of foundational and domain engineering understanding."
    },
    {
      category: "Communication",
      score: commScore,
      max: 25,
      description: "Clarity of articulation, concise structure, and professional presence."
    },
    {
      category: "Problem Solving",
      score: probScore,
      max: 25,
      description: "Logical approach, handling edge cases, and stepwise problem breakdown."
    },
    {
      category: "Confidence",
      score: confScore,
      max: 25,
      description: "Poise under technical questioning, composure, and adaptability."
    }
  ];

  return (
    <div className="space-y-6">
      <PageHeader
        title="Final Interview Report"
        description={`Evaluated by ${mentorName} for ${interviewRole} on ${formatDate(interviewDate)}.`}
        action={
          <div className="flex flex-wrap gap-2">
            <Button variant="ghost" asChild>
              <Link to="/student/interviews">
                <ArrowLeft className="mr-1.5 size-4" /> Back to Interviews
              </Link>
            </Button>
            <Button
              variant="outline"
              onClick={() => setShowFullTranscript((v) => !v)}
              className="gap-1.5 text-xs"
            >
              <FileText className="size-3.5" /> {showFullTranscript ? "Hide Transcript" : "View Full Transcript"}
            </Button>
          </div>
        }
      />

      {/* Main Grid: Left Column Assessment, Right Column Summary & Feedback */}
      <div className="grid gap-6 lg:grid-cols-3">
        {/* Left Column: Report Details & Marks Breakdown (2 cols) */}
        <div className="space-y-6 lg:col-span-2">
          {/* Metadata Card */}
          <Card className="surface-card border shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex flex-wrap items-center justify-between gap-2">
                <div>
                  <CardTitle className="text-lg font-bold text-foreground">{interviewTitle}</CardTitle>
                  <CardDescription className="text-xs text-muted-foreground mt-1">
                    Official evaluation conducted and scored by your mentor.
                  </CardDescription>
                </div>
                <Badge
                  variant={isPublished ? "default" : "outline"}
                  className={
                    isPublished
                      ? "bg-emerald-600 hover:bg-emerald-700 text-white font-semibold"
                      : "text-amber-600 border-amber-400 bg-amber-50"
                  }
                >
                  {isPublished ? "Evaluation Published" : "Evaluation Pending"}
                </Badge>
              </div>
            </CardHeader>

            <CardContent className="pt-4 grid grid-cols-2 sm:grid-cols-4 gap-4 text-xs">
              <div className="p-3 rounded-xl border bg-muted/20">
                <span className="text-[10px] text-muted-foreground block font-semibold uppercase tracking-wider flex items-center gap-1">
                  <User className="size-3 text-primary" /> Candidate
                </span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block">{studentName}</span>
              </div>

              <div className="p-3 rounded-xl border bg-muted/20">
                <span className="text-[10px] text-muted-foreground block font-semibold uppercase tracking-wider flex items-center gap-1">
                  <User className="size-3 text-primary" /> Mentor
                </span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block">{mentorName}</span>
              </div>

              <div className="p-3 rounded-xl border bg-muted/20">
                <span className="text-[10px] text-muted-foreground block font-semibold uppercase tracking-wider flex items-center gap-1">
                  <Briefcase className="size-3 text-primary" /> Target Role
                </span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block truncate">
                  {interviewRole}
                </span>
              </div>

              <div className="p-3 rounded-xl border bg-muted/20">
                <span className="text-[10px] text-muted-foreground block font-semibold uppercase tracking-wider flex items-center gap-1">
                  <Clock className="size-3 text-primary" /> Date
                </span>
                <span className="font-semibold text-foreground text-sm mt-0.5 block">
                  {formatDate(interviewDate)}
                </span>
              </div>
            </CardContent>
          </Card>

          {/* Marks Allocated by Mentor: 4 Categories (25 marks each = 100 total) */}
          <Card className="surface-card border shadow-xs">
            <CardHeader className="pb-3 border-b">
              <div className="flex items-center justify-between">
                <div>
                  <CardTitle className="text-base font-semibold">
                    Marks Allocated by Mentor
                  </CardTitle>
                  <CardDescription className="text-xs text-muted-foreground mt-0.5">
                    Manual scoring across 4 evaluation categories (Total: 100 marks).
                  </CardDescription>
                </div>
                <div className="text-right">
                  <span className="text-[10px] uppercase text-muted-foreground block font-semibold">
                    Total Score
                  </span>
                  <span className="text-2xl font-extrabold text-primary">
                    {overallScore !== null ? `${overallScore} / 100` : "— / 100"}
                  </span>
                </div>
              </div>
            </CardHeader>

            <CardContent className="pt-5 space-y-4">
              <div className="grid gap-3 sm:grid-cols-2">
                {rubricItems.map((r) => {
                  const percent = r.score !== null ? Math.round((r.score / r.max) * 100) : 0;
                  return (
                    <div key={r.category} className="p-3.5 rounded-xl border bg-card space-y-2 shadow-2xs">
                      <div className="flex items-center justify-between text-xs">
                        <span className="font-semibold text-foreground">{r.category}</span>
                        <span className="font-bold text-primary text-sm">
                          {r.score !== null ? `${r.score} / ${r.max}` : `— / ${r.max}`}
                        </span>
                      </div>
                      <Progress value={percent} className="h-2" />
                      <p className="text-[11px] text-muted-foreground leading-normal">{r.description}</p>
                    </div>
                  );
                })}
              </div>
            </CardContent>
          </Card>

          {/* Actual Conversation Transcript */}
          {showFullTranscript && (
            <Card className="surface-card border shadow-xs">
              <CardHeader className="pb-3 border-b">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <FileText className="size-4 text-primary" /> Actual Conversation Transcript
                  </CardTitle>
                  <Badge variant="outline" className="text-xs">
                    {transcriptsList.length} Utterances Captured
                  </Badge>
                </div>
                <CardDescription className="text-xs text-muted-foreground">
                  Verbatim spoken dialogue between candidate and mentor recorded during the live interview.
                </CardDescription>
              </CardHeader>

              <CardContent className="pt-4">
                {transcriptsList.length > 0 ? (
                  <div className="space-y-3 max-h-96 overflow-y-auto pr-2">
                    {transcriptsList.map((t: any) => {
                      const isMentor = t.speaker_role === "MENTOR";
                      return (
                        <div
                          key={t.id}
                          className={`p-3 rounded-xl border text-xs leading-relaxed ${isMentor
                            ? "bg-primary/5 border-primary/20 text-foreground"
                            : "bg-muted/30 border-border text-foreground"
                            }`}
                        >
                          <div className="flex items-center justify-between text-[11px] mb-1 font-semibold">
                            <span className={isMentor ? "text-primary" : "text-emerald-700 dark:text-emerald-400"}>
                              {t.speaker_name} ({isMentor ? "Mentor" : "Student"})
                            </span>
                            <span className="font-mono text-muted-foreground text-[10px]">
                              {Math.floor(t.timestamp_seconds / 60)}:
                              {(t.timestamp_seconds % 60).toString().padStart(2, "0")}
                            </span>
                          </div>
                          <p className="text-foreground/90 whitespace-pre-wrap">{t.text}</p>
                        </div>
                      );
                    })}
                  </div>
                ) : (
                  <div className="p-8 text-center text-xs text-muted-foreground border border-dashed rounded-xl">
                    <AlertCircle className="size-8 mx-auto text-muted-foreground/40 mb-2" />
                    <p className="font-semibold text-foreground">Transcript incomplete</p>
                    <p className="mt-1 max-w-sm mx-auto">
                      No spoken dialogue was captured during this session.
                    </p>
                  </div>
                )}
              </CardContent>
            </Card>
          )}
        </div>

        {/* Right Column: Score Badge & Mentor Feedback (1 col) */}
        <div className="space-y-6 min-w-0">
          {/* Total Score Display Card */}
          <Card className="surface-card border shadow-xs text-center p-6">
            <span className="text-xs font-semibold uppercase tracking-wider text-primary block">
              Final Evaluation Score
            </span>
            <span className="text-5xl font-extrabold text-foreground mt-2 block">
              {overallScore !== null ? `${overallScore} / 100` : "— / 100"}
            </span>
            <p className="text-xs text-muted-foreground mt-2">
              {overallScore !== null
                ? "Allocated across Technical, Communication, Problem Solving, and Confidence."
                : "Evaluation score has not been published yet."}
            </p>

            <div className="flex items-center justify-center gap-3 pt-4 mt-4 border-t border-border">
              <Avatar className="size-10 border border-primary/20">
                <AvatarFallback className="bg-primary/10 text-primary font-bold">
                  {initials(mentorName)}
                </AvatarFallback>
              </Avatar>
              <div className="text-left">
                <p className="text-xs font-semibold text-foreground">{mentorName}</p>
                <p className="text-[11px] text-muted-foreground">Evaluator · Mentor</p>
              </div>
            </div>
          </Card>

          {/* Mentor Written Feedback */}
          <Card className="surface-card border shadow-xs">
            <CardHeader className="pb-3 border-b">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Quote className="size-3.5 text-primary" /> Mentor Written Feedback
              </CardTitle>
            </CardHeader>
            <CardContent className="pt-4 text-xs space-y-3">
              {mentorFeedback ? (
                <div className="rounded-xl bg-accent/20 border p-3.5 text-foreground leading-relaxed italic whitespace-pre-wrap">
                  &ldquo;{mentorFeedback}&rdquo;
                </div>
              ) : (
                <p className="text-muted-foreground text-center py-4 italic">
                  Mentor has not submitted personalized comments yet.
                </p>
              )}

              <div className="text-[11px] text-muted-foreground space-y-1 pt-2 border-t">
                <p>Scheduled: {formatDate(interviewDate)}</p>
                <p>Status: {isPublished ? "Completed & Published" : "Pending Evaluation"}</p>
              </div>
            </CardContent>
          </Card>

          {/* Mentorship Journey Navigation */}
          <Card className="surface-card border shadow-xs">
            <CardHeader className="pb-2">
              <CardTitle className="text-sm font-semibold flex items-center gap-1.5">
                <Target className="size-3.5 text-primary" /> Next Steps
              </CardTitle>
            </CardHeader>
            <CardContent className="text-xs space-y-2">
              <p className="text-muted-foreground">
                Action items assigned by your mentor are synced in your Mentorship Journey and Action Tracker.
              </p>
              <Button asChild size="sm" variant="outline" className="w-full gap-1.5">
                <Link to="/student/journey">
                  View Mentorship Journey & Action Tracker
                </Link>
              </Button>
            </CardContent>
          </Card>
        </div>
      </div>
    </div>
  );
}

export default EvaluationPage;
