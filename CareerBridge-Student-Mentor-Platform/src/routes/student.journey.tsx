import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { PageHeader } from "@/components/common/PageHeader";
import { useState } from "react";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import {
  CheckCircle2, Circle, Loader2, AlertCircle, RefreshCw, CalendarDays, Video,
  FileText, Award, Sparkles, ChevronRight, Clock, ShieldCheck, CheckCheck, Info
} from "lucide-react";
import { cn } from "@/lib/utils";
import { formatDate } from "@/utils/format";
import { Button } from "@/components/ui/button";
import { getStudentJourney, type JourneyData, type JourneyMilestone } from "@/services/studentDashboardService";
import { ActionTracker } from "@/components/common/ActionTracker";

export const Route = createFileRoute("/student/journey")({
  head: () => ({
    meta: [
      { title: "Mentorship Journey — CareerBridge" },
      {
        name: "description",
        content: "Track your actual milestones from registration to program completion based on real database records.",
      },
      { property: "og:title", content: "Mentorship Journey — CareerBridge" },
      {
        property: "og:description",
        content: "Real milestone-by-milestone mentorship progress.",
      },
    ],
  }),
  component: JourneyPage,
});

function JourneyPage() {
  const { user } = useAuth();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";
  const [selectedMilestone, setSelectedMilestone] = useState<JourneyMilestone | null>(null);

  const {
    data: journey,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery<JourneyData>({
    queryKey: ["student-journey", studentId],
    queryFn: () => getStudentJourney(studentId),
    enabled: !!studentId,
  });

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Calculating your mentorship journey from database...</span>
      </div>
    );
  }

  if (isError || !journey) {
    return (
      <div className="space-y-6">
        <PageHeader title="Mentorship Journey" description="Track your milestone progress." />
        <Card className="surface-card border-destructive/30 p-8 text-center">
          <AlertCircle className="mx-auto size-10 text-destructive mb-3" />
          <h3 className="text-lg font-semibold">Unable to load journey data</h3>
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

  const {
    milestones,
    stages = [],
    activityHistory,
    completedCount,
    totalCount,
    progressPercentage,
    currentStage,
    nextMilestone,
    isCompleted
  } = journey;

  // Fallback stages if not provided by backend
  const displayStages = stages.length > 0 ? stages : [
    {
      stageId: 1,
      stageName: "Stage 1 — Getting Started",
      milestones: milestones.slice(0, 4),
      completedCount: milestones.slice(0, 4).filter(m => m.status === "Completed").length,
      totalCount: 4,
      isCurrentStage: currentStage.includes("Getting Started")
    },
    {
      stageId: 2,
      stageName: "Stage 2 — Initial Mentorship",
      milestones: milestones.slice(4, 7),
      completedCount: milestones.slice(4, 7).filter(m => m.status === "Completed").length,
      totalCount: 3,
      isCurrentStage: currentStage.includes("Initial Mentorship")
    },
    {
      stageId: 3,
      stageName: "Stage 3 — Skill Development",
      milestones: milestones.slice(7, 13),
      completedCount: milestones.slice(7, 13).filter(m => m.status === "Completed").length,
      totalCount: 6,
      isCurrentStage: currentStage.includes("Skill Development")
    },
    {
      stageId: 4,
      stageName: "Stage 4 — Career Preparation",
      milestones: milestones.slice(13, 18),
      completedCount: milestones.slice(13, 18).filter(m => m.status === "Completed").length,
      totalCount: 5,
      isCurrentStage: currentStage.includes("Career Preparation")
    },
    {
      stageId: 5,
      stageName: "Stage 5 — Completion",
      milestones: milestones.slice(18, 20),
      completedCount: milestones.slice(18, 20).filter(m => m.status === "Completed").length,
      totalCount: 2,
      isCurrentStage: currentStage.includes("Completion")
    }
  ];

  return (
    <>
      <PageHeader
        title="Mentorship Journey"
        description="Dynamic roadmap across 20 verified milestones calculated strictly from real database records."
      />

      {/* Completion Banner */}
      {isCompleted && (
        <Card className="surface-card border-emerald-500/30 bg-emerald-500/10 text-emerald-950 dark:text-emerald-100 mb-6">
          <CardContent className="p-6 flex flex-wrap items-center justify-between gap-4">
            <div className="flex items-center gap-3">
              <div className="size-12 rounded-full bg-emerald-500/20 flex items-center justify-center text-emerald-600 dark:text-emerald-400">
                <Award className="size-7" />
              </div>
              <div>
                <h3 className="text-lg font-bold">Mentorship Program Completed!</h3>
                <p className="text-sm text-emerald-800 dark:text-emerald-300">
                  Congratulations! All 20 milestones and final reviews have been fulfilled.
                </p>
              </div>
            </div>
            <Badge className="bg-emerald-600 hover:bg-emerald-700 text-white px-3 py-1 text-sm font-semibold">
              Certified Graduate
            </Badge>
          </CardContent>
        </Card>
      )}

      {/* Section A: Progress Overview Cards */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="surface-card">
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
              Overall Progress
            </p>
            <div className="mt-2 flex items-baseline justify-between">
              <span className="text-3xl font-extrabold text-primary">{progressPercentage}%</span>
              <span className="text-xs text-muted-foreground font-medium">
                {completedCount} / {totalCount} Milestones
              </span>
            </div>
            <Progress value={progressPercentage} className="mt-3 h-2" />
          </CardContent>
        </Card>

        <Card className="surface-card">
          <CardContent className="p-5">
            <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
              Current Active Stage
            </p>
            <p className="mt-2 text-base font-bold text-foreground line-clamp-1">
              {currentStage}
            </p>
            <p className="mt-1 text-xs text-muted-foreground">
              Based on verified activity
            </p>
          </CardContent>
        </Card>

        <Card className="surface-card lg:col-span-2">
          <CardContent className="p-5">
            <div className="flex items-center justify-between">
              <p className="text-xs uppercase tracking-wide text-muted-foreground font-semibold">
                Next Milestone Target
              </p>
              {nextMilestone && (
                <Badge variant="outline" className="text-[10px]">
                  Pending Action
                </Badge>
              )}
            </div>
            <p className="mt-2 text-base font-bold text-foreground">
              {nextMilestone?.title ?? "All defined milestones completed!"}
            </p>
            <p className="mt-1 text-xs text-muted-foreground line-clamp-2">
              {nextMilestone?.description ?? "You have reached the final stage of your mentorship roadmap."}
            </p>
          </CardContent>
        </Card>
      </div>

      {/* Main Tabs: Stage-Based Roadmap vs Activity History */}
      <div className="mt-8">
        <Tabs defaultValue="roadmap" className="space-y-6">
          <TabsList className="grid w-full max-w-md grid-cols-2">
            <TabsTrigger value="roadmap" className="flex items-center gap-2">
              <Sparkles className="size-4" />
              <span>Milestones Roadmap ({completedCount}/{totalCount})</span>
            </TabsTrigger>
            <TabsTrigger value="history" className="flex items-center gap-2">
              <CalendarDays className="size-4" />
              <span>Activity History ({activityHistory?.sessions?.length ?? 0})</span>
            </TabsTrigger>
          </TabsList>

          {/* TAB 1: Stage-Based Connected Timeline */}
          <TabsContent value="roadmap" className="space-y-6">
            {displayStages.map((stage) => {
              const isStageComplete = stage.completedCount === stage.totalCount && stage.totalCount > 0;

              return (
                <Card key={stage.stageId} className="surface-card overflow-hidden">
                  <CardHeader className="bg-muted/30 pb-3 border-b">
                    <div className="flex flex-wrap items-center justify-between gap-2">
                      <div className="flex items-center gap-2.5">
                        <div className={cn(
                          "size-7 rounded-lg flex items-center justify-center font-bold text-xs",
                          isStageComplete 
                            ? "bg-emerald-500/20 text-emerald-600 dark:text-emerald-400"
                            : stage.isCurrentStage
                            ? "bg-primary text-primary-foreground"
                            : "bg-muted text-muted-foreground"
                        )}>
                          {stage.stageId}
                        </div>
                        <div>
                          <CardTitle className="text-base font-semibold">{stage.stageName}</CardTitle>
                          <p className="text-xs text-muted-foreground">
                            {stage.completedCount} of {stage.totalCount} milestones completed
                          </p>
                        </div>
                      </div>

                      <Badge
                        variant={isStageComplete ? "default" : stage.isCurrentStage ? "secondary" : "outline"}
                        className="text-xs"
                      >
                        {isStageComplete ? "Stage Completed" : stage.isCurrentStage ? "In Progress" : "Upcoming"}
                      </Badge>
                    </div>
                  </CardHeader>

                  <CardContent className="p-6">
                    <ol className="relative space-y-6 border-l-2 border-border/80 pl-6 ml-3">
                      {stage.milestones.map((m) => {
                        const isCompleted = m.status === "Completed";
                        const isInProgress = m.status === "In Progress";
                        const isBlocked = m.status === "Blocked";

                        return (
                          <li
                            key={m.id}
                            onClick={() => setSelectedMilestone(m)}
                            className="relative group cursor-pointer transition-all hover:translate-x-1"
                          >
                            {/* Connected Timeline Icon */}
                            <span
                              className={cn(
                                "absolute -left-[35px] flex size-7 items-center justify-center rounded-full border-2 bg-background transition-colors",
                                isCompleted
                                  ? "border-emerald-500 text-emerald-600 bg-emerald-50 dark:bg-emerald-950/40"
                                  : isInProgress
                                  ? "border-primary text-primary bg-primary/10 ring-4 ring-primary/20 animate-pulse"
                                  : isBlocked
                                  ? "border-amber-500 text-amber-600 bg-amber-50 dark:bg-amber-950/30"
                                  : "border-border text-muted-foreground group-hover:border-foreground/50"
                              )}
                            >
                              {isCompleted ? (
                                <CheckCircle2 className="size-4 text-emerald-600 dark:text-emerald-400" />
                              ) : isInProgress ? (
                                <Clock className="size-3.5 text-primary" />
                              ) : isBlocked ? (
                                <AlertCircle className="size-3.5 text-amber-500" />
                              ) : (
                                <Circle className="size-3" />
                              )}
                            </span>

                            {/* Milestone Card Body */}
                            <div className="rounded-xl border border-border/60 p-4 transition-all group-hover:border-primary/40 group-hover:bg-muted/20">
                              <div className="flex flex-wrap items-center justify-between gap-2">
                                <div className="flex items-center gap-2">
                                  <h4 className="font-semibold text-foreground text-sm group-hover:text-primary transition-colors">
                                    {m.title}
                                  </h4>
                                  <Badge
                                    variant={
                                      isCompleted
                                        ? "default"
                                        : isInProgress
                                        ? "secondary"
                                        : isBlocked
                                        ? "destructive"
                                        : "outline"
                                    }
                                    className={cn(
                                      "text-[10px] font-medium",
                                      isCompleted && "bg-emerald-600 hover:bg-emerald-700 text-white"
                                    )}
                                  >
                                    {m.status}
                                  </Badge>
                                </div>

                                {m.date && (
                                  <span className="text-xs text-muted-foreground flex items-center gap-1">
                                    <Clock className="size-3" /> {formatDate(m.date)}
                                  </span>
                                )}
                              </div>

                              <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed">
                                {m.description}
                              </p>

                              {m.evidence && (
                                <div className="mt-2.5 flex items-center gap-1.5 text-[11px] text-primary bg-primary/5 px-2.5 py-1 rounded-md border border-primary/20 w-fit">
                                  <ShieldCheck className="size-3.5" />
                                  <span>{m.evidence}</span>
                                </div>
                              )}

                              <div className="mt-3 flex items-center justify-end text-[11px] text-muted-foreground group-hover:text-primary transition-colors">
                                <span>Click for milestone details</span>
                                <ChevronRight className="size-3 ml-0.5" />
                              </div>
                            </div>
                          </li>
                        );
                      })}
                    </ol>
                  </CardContent>
                </Card>
              );
            })}
          </TabsContent>

          {/* TAB 2: Actual Mentoring Activity History (Sessions, Interviews, Reviews) */}
          <TabsContent value="history" className="space-y-6">
            {/* Repeatable Mentoring Sessions History */}
            <Card className="surface-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <CalendarDays className="size-4 text-primary" />
                    Mentoring Sessions ({activityHistory?.sessions?.length ?? 0})
                  </CardTitle>
                  <span className="text-xs text-muted-foreground">Repeatable 1-on-1 Sessions</span>
                </div>
              </CardHeader>
              <CardContent>
                {activityHistory?.sessions && activityHistory.sessions.length > 0 ? (
                  <div className="divide-y divide-border/60">
                    {activityHistory.sessions.map((s, idx) => (
                      <div key={s.id} className="py-3.5 first:pt-0 last:pb-0 flex flex-wrap items-center justify-between gap-3">
                        <div className="space-y-1">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm text-foreground">{s.title}</span>
                            <Badge variant="outline" className="text-xs bg-muted/40">
                              {s.sessionType}
                            </Badge>
                            <Badge
                              variant={s.status === "COMPLETED" ? "default" : "secondary"}
                              className={cn("text-[10px]", s.status === "COMPLETED" && "bg-emerald-600 text-white")}
                            >
                              {s.status}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground flex items-center gap-3">
                            <span>Date: {formatDate(s.sessionDate)}</span>
                            <span>Duration: {s.duration} mins</span>
                          </div>
                          {s.completionNotes && (
                            <p className="text-xs text-muted-foreground italic bg-muted/40 px-2 py-1 rounded border border-border/40 mt-1 max-w-xl">
                              Notes: "{s.completionNotes}"
                            </p>
                          )}
                        </div>
                        {s.meetingLink && (
                          <Button size="sm" variant="outline" asChild className="text-xs h-7">
                            <a href={s.meetingLink} target="_blank" rel="noreferrer">
                              Meeting Link
                            </a>
                          </Button>
                        )}
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No mentoring sessions recorded yet. Schedule an Introductory Session to get started.
                  </p>
                )}
              </CardContent>
            </Card>

            {/* Mock Interviews History */}
            <Card className="surface-card">
              <CardHeader>
                <div className="flex items-center justify-between">
                  <CardTitle className="text-base font-semibold flex items-center gap-2">
                    <Video className="size-4 text-primary" />
                    Mock Interview Assessments ({activityHistory?.interviews?.length ?? 0})
                  </CardTitle>
                  <span className="text-xs text-muted-foreground">Technical & HR Interviews</span>
                </div>
              </CardHeader>
              <CardContent>
                {activityHistory?.interviews && activityHistory.interviews.length > 0 ? (
                  <div className="divide-y divide-border/60">
                    {activityHistory.interviews.map((iv) => (
                      <div key={iv.id} className="py-3.5 first:pt-0 last:pb-0 flex items-center justify-between gap-3">
                        <div className="space-y-0.5">
                          <div className="flex items-center gap-2">
                            <span className="font-semibold text-sm">
                              {iv.domain || "Technical"} Mock Interview #{iv.id}
                            </span>
                            <Badge variant={iv.reportStatus === "PUBLISHED" ? "default" : "secondary"} className="text-[10px]">
                              {iv.reportStatus || "Completed"}
                            </Badge>
                          </div>
                          <div className="text-xs text-muted-foreground">
                            Date: {formatDate(iv.interviewDate)} · Duration: {iv.durationMinutes} mins
                          </div>
                        </div>
                        <div className="text-right">
                          {iv.overallScore !== null ? (
                            <span className="text-sm font-bold text-primary">{iv.overallScore}/100</span>
                          ) : (
                            <span className="text-xs text-muted-foreground italic">Evidence Assessment Pending</span>
                          )}
                        </div>
                      </div>
                    ))}
                  </div>
                ) : (
                  <p className="text-sm text-muted-foreground py-4 text-center">
                    No mock interviews completed yet. Complete a mock interview in Career Preparation stage.
                  </p>
                )}
              </CardContent>
            </Card>
          </TabsContent>
        </Tabs>
      </div>

      {/* Action Tracker */}
      <div className="mt-8">
        <ActionTracker
          studentId={Number(studentId)}
          currentUserId={user?.id || 0}
          currentUserRole="STUDENT"
          title="Mentorship Action Tracker"
          description="Personalized follow-ups and preparation tasks assigned by your mentor."
        />
      </div>

      {/* Milestone Details Dialog (Part 2.5 D) */}
      <Dialog open={!!selectedMilestone} onOpenChange={(open) => !open && setSelectedMilestone(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <Sparkles className="size-5 text-primary" />
              {selectedMilestone?.title}
            </DialogTitle>
            <DialogDescription>
              {selectedMilestone?.stage || "Milestone Details"}
            </DialogDescription>
          </DialogHeader>

          {selectedMilestone && (
            <div className="space-y-4 text-sm mt-2">
              <div>
                <span className="text-xs font-semibold uppercase text-muted-foreground">Objective & Meaning</span>
                <p className="text-foreground mt-0.5 leading-relaxed">{selectedMilestone.description}</p>
              </div>

              <div className="grid grid-cols-2 gap-3 p-3 rounded-lg bg-muted/40 border text-xs">
                <div>
                  <span className="text-muted-foreground uppercase font-semibold">Current Status</span>
                  <div className="mt-1">
                    <Badge
                      variant={
                        selectedMilestone.status === "Completed"
                          ? "default"
                          : selectedMilestone.status === "In Progress"
                          ? "secondary"
                          : selectedMilestone.status === "Blocked"
                          ? "destructive"
                          : "outline"
                      }
                      className={cn(
                        "text-xs",
                        selectedMilestone.status === "Completed" && "bg-emerald-600 text-white"
                      )}
                    >
                      {selectedMilestone.status}
                    </Badge>
                  </div>
                </div>

                <div>
                  <span className="text-muted-foreground uppercase font-semibold">Verified Date</span>
                  <p className="text-foreground font-medium mt-1">
                    {selectedMilestone.date ? formatDate(selectedMilestone.date) : "Pending completion"}
                  </p>
                </div>
              </div>

              <div>
                <span className="text-xs font-semibold uppercase text-muted-foreground">Verification Evidence</span>
                <div className="mt-1 p-2.5 rounded-lg bg-background border border-border/80 text-xs text-muted-foreground flex items-start gap-2">
                  <ShieldCheck className="size-4 text-primary shrink-0 mt-0.5" />
                  <span>
                    {selectedMilestone.evidence || "Completion requires verified event records in the platform database."}
                  </span>
                </div>
              </div>
            </div>
          )}

          <DialogFooter className="mt-3">
            <Button variant="outline" onClick={() => setSelectedMilestone(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}