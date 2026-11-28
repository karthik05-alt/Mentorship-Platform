import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { PageHeader } from "@/components/common/PageHeader";
import { Star, Loader2, MessageSquare, AlertCircle, RefreshCw } from "lucide-react";
import { toast } from "sonner";
import { cn } from "@/lib/utils";
import { formatDate } from "@/utils/format";
import {
  getStudentFeedback,
  submitStudentFeedback,
  getStudentSessions,
  type FeedbackRecord
} from "@/services/studentDashboardService";

export const Route = createFileRoute("/student/feedback")({
  head: () => ({
    meta: [
      { title: "Feedback — CareerBridge" },
      { name: "description", content: "Submit session feedback and view submitted reviews." },
      { property: "og:title", content: "Feedback — CareerBridge" },
      { property: "og:description", content: "Share real feedback on your mentorship sessions." },
    ],
  }),
  component: FeedbackPage,
});

function StarRating({ value, onChange }: { value: number; onChange: (v: number) => void }) {
  return (
    <div className="flex gap-1.5">
      {[1, 2, 3, 4, 5].map((n) => (
        <button
          key={n}
          type="button"
          onClick={() => onChange(n)}
          className="transition-transform hover:scale-110"
          aria-label={`${n} stars`}
        >
          <Star
            className={cn(
              "size-6 transition-colors",
              n <= value ? "fill-warning text-warning" : "text-muted-foreground/30 hover:text-muted-foreground/60"
            )}
          />
        </button>
      ))}
      {value > 0 ? (
        <span className="ml-2 text-xs font-semibold text-foreground self-center">
          {value}/5
        </span>
      ) : null}
    </div>
  );
}

function FeedbackPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const {
    data: feedbacks = [],
    isLoading,
    isError,
    error,
    refetch
  } = useQuery<FeedbackRecord[]>({
    queryKey: ["student-feedback", studentId],
    queryFn: () => getStudentFeedback(studentId),
    enabled: !!studentId,
  });

  const { data: sessionsData } = useQuery({
    queryKey: ["student-sessions", studentId],
    queryFn: () => getStudentSessions(studentId),
    enabled: !!studentId,
  });

  const [sessionId, setSessionId] = useState<string>("");
  const [rating, setRating] = useState<number>(0);
  const [comment, setComment] = useState("");

  const submitMutation = useMutation({
    mutationFn: (payload: { sessionId?: number | null; rating: number; comment?: string }) =>
      submitStudentFeedback(studentId, payload),
    onSuccess: () => {
      toast.success("Feedback saved successfully to MySQL database");
      setSessionId("");
      setRating(0);
      setComment("");
      queryClient.invalidateQueries({ queryKey: ["student-feedback", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-journey", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-dashboard", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to submit feedback");
    }
  });

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    if (rating === 0) {
      toast.error("Please provide a star rating");
      return;
    }
    submitMutation.mutate({
      sessionId: sessionId ? parseInt(sessionId, 10) : null,
      rating,
      comment: comment.trim() || undefined
    });
  };

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Loading feedback records from database...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="Feedback" description="Session ratings and feedback." />
        <Card className="surface-card border-destructive/30 p-8 text-center">
          <AlertCircle className="mx-auto size-10 text-destructive mb-3" />
          <h3 className="text-lg font-semibold">Unable to load feedback data</h3>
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

  const completedSessions = sessionsData?.previous ?? [];

  return (
    <>
      <PageHeader
        title="Feedback"
        description="Share honest feedback on your completed mentorship sessions to maintain high quality."
      />

      <div className="grid gap-6 lg:grid-cols-2 mt-6">
        {/* Submit Feedback Form */}
        <Card className="surface-card">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Submit Session Feedback</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-5" onSubmit={handleSubmit}>
              <div>
                <Label className="mb-1.5 block">Eligible Session</Label>
                {completedSessions.length > 0 ? (
                  <Select value={sessionId} onValueChange={setSessionId}>
                    <SelectTrigger>
                      <SelectValue placeholder="Select a completed session" />
                    </SelectTrigger>
                    <SelectContent>
                      {completedSessions.map((s) => (
                        <SelectItem key={s.id} value={String(s.id)}>
                          {s.topic} — {s.mentor} ({formatDate(s.date)})
                        </SelectItem>
                      ))}
                    </SelectContent>
                  </Select>
                ) : (
                  <p className="text-xs text-muted-foreground p-2 rounded-lg bg-muted/30 border border-border">
                    General mentorship feedback (no specific completed session required).
                  </p>
                )}
              </div>

              <div>
                <Label className="mb-2 block">Mentor & Session Rating</Label>
                <StarRating value={rating} onChange={setRating} />
              </div>

              <div>
                <Label className="mb-1.5 block">Comments & Observations</Label>
                <Textarea
                  value={comment}
                  onChange={(e) => setComment(e.target.value)}
                  placeholder="What went well during your session? What areas could be improved?"
                  rows={4}
                />
              </div>

              <Button type="submit" disabled={submitMutation.isPending || rating === 0}>
                {submitMutation.isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                Submit Feedback
              </Button>
            </form>
          </CardContent>
        </Card>

        {/* Submitted Feedback List */}
        <Card className="surface-card">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Your Submitted Feedback</CardTitle>
          </CardHeader>
          <CardContent>
            {feedbacks.length === 0 ? (
              <div className="py-12 text-center">
                <MessageSquare className="mx-auto size-10 text-muted-foreground/40 mb-3" />
                <h4 className="font-semibold text-foreground">No feedback submitted yet.</h4>
                <p className="text-sm text-muted-foreground mt-1 max-w-xs mx-auto">
                  Submit feedback after your mentorship sessions to keep a record of your evaluations.
                </p>
              </div>
            ) : (
              <div className="space-y-3">
                {feedbacks.map((f) => (
                  <div key={f.id} className="rounded-xl border border-border p-4 bg-card space-y-2">
                    <div className="flex items-center justify-between">
                      <p className="font-semibold text-foreground text-sm">{f.sessionTopic}</p>
                      <span className="text-xs text-muted-foreground">{formatDate(f.date)}</span>
                    </div>

                    <p className="text-xs text-muted-foreground">Mentor: {f.mentorName}</p>

                    <div className="flex items-center gap-1 text-xs font-semibold text-warning">
                      <Star className="size-3.5 fill-warning text-warning" />
                      <span>{f.rating} / 5</span>
                    </div>

                    {f.comment ? (
                      <p className="text-xs text-muted-foreground leading-relaxed pt-1">
                        "{f.comment}"
                      </p>
                    ) : null}
                  </div>
                ))}
              </div>
            )}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
