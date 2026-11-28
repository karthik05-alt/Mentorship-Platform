import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useAuth } from "@/hooks/useAuth";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/common/PageHeader";
import { initials } from "@/utils/format";
import { CalendarPlus, MessageSquare, RefreshCcw, Star, Loader2, UserCheck, Clock, AlertCircle, CheckCircle2, ShieldCheck, ArrowRight } from "lucide-react";
import { toast } from "sonner";
import { getStudentMentorship, type MentorshipStatusData } from "@/services/studentDashboardService";
import { requestMentorChange, fetchMentorChangeRequest } from "@/services/studentService";

export const Route = createFileRoute("/student/my-mentor")({
  head: () => ({
    meta: [
      { title: "My Mentor — CareerBridge" },
      { name: "description", content: "Your assigned mentor's details, domain expertise, and mentorship status." },
      { property: "og:title", content: "My Mentor — CareerBridge" },
      { property: "og:description", content: "Your assigned mentor on CareerBridge." },
    ],
  }),
  component: MyMentorPage,
});

const reasons = [
  "Different career domain",
  "Mentor is not responding",
  "Communication difficulties",
  "Mentor's expertise does not match my career goal",
  "Scheduling or availability difficulties",
  "Need different technical guidance",
  "Other"
];

function MyMentorPage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const {
    data: mentorship,
    isLoading,
    isError,
    error,
    refetch: refetchMentorship
  } = useQuery<MentorshipStatusData>({
    queryKey: ["student-mentorship", studentId],
    queryFn: () => getStudentMentorship(studentId),
    enabled: !!studentId,
  });

  // Query active mentor change request
  const {
    data: changeRequestData,
    isLoading: loadingChangeReq,
    refetch: refetchChangeReq
  } = useQuery({
    queryKey: ["mentor-change-request", studentId],
    queryFn: () => fetchMentorChangeRequest(studentId),
    enabled: !!studentId,
  });

  const activeRequest = changeRequestData?.request;
  const isRequestPending = activeRequest?.status === "PENDING" || activeRequest?.status === "UNDER_REVIEW";

  const [open, setOpen] = useState(false);
  const [confirmStep, setConfirmStep] = useState(false);
  const [reason, setReason] = useState("");
  const [details, setDetails] = useState("");
  const [submittingChange, setSubmittingChange] = useState(false);

  const trimmedDetails = details.trim();
  const isDetailsValid = trimmedDetails.length >= 15 && trimmedDetails.length <= 1000;
  const canSubmit = !!reason && isDetailsValid;

  const handleMentorChangeSubmit = async () => {
    if (!reason) {
      toast.error("Please select a reason category for the change request.");
      return;
    }
    if (trimmedDetails.length < 15) {
      toast.error("Please provide at least 15 characters of meaningful explanation.");
      return;
    }
    if (trimmedDetails.length > 1000) {
      toast.error("Explanation must not exceed 1000 characters.");
      return;
    }

    setSubmittingChange(true);
    try {
      const res = await requestMentorChange(studentId, reason, trimmedDetails);
      toast.success(res.message || "Mentor change request submitted for administrator review.");
      setOpen(false);
      setConfirmStep(false);
      setReason("");
      setDetails("");
      refetchChangeReq();
      refetchMentorship();
    } catch (err: any) {
      const errMsg = err?.message || err?.data?.message || err?.data?.error || "Failed to submit request. Please try again.";
      toast.error(errMsg);
    } finally {
      setSubmittingChange(false);
    }
  };


  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Checking mentor assignment status...</span>
      </div>
    );
  }

  if (isError) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Mentor" description="Your assigned mentor relationship." />
        <Card className="surface-card border-destructive/30 p-8 text-center">
          <AlertCircle className="mx-auto size-10 text-destructive mb-3" />
          <h3 className="text-lg font-semibold">Unable to load mentor information</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Error connecting to backend."}
          </p>
        </Card>
      </div>
    );
  }

  const status = mentorship?.status || "UNASSIGNED";
  const mentor = mentorship?.mentor;

  // State 1: PENDING (Admin selected mentor, mentor awaiting acceptance)
  if (status === "PENDING") {
    return (
      <>
        <PageHeader
          title="My Mentor"
          description="Mentor assignment status and communication."
        />
        <Card className="surface-card max-w-2xl mt-6 border-warning/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <Clock className="size-5 text-warning" />
              <CardTitle className="text-xl">Your mentor request is awaiting acceptance.</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm leading-relaxed">
              An administrator has selected a mentor for your profile. Your mentorship request is currently awaiting the mentor's confirmation. Once accepted, you will have access to schedule 1-on-1 sessions, message your mentor, and start your roadmap.
            </p>
            <div className="pt-4 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-warning animate-pulse" />
              <span>Status: Pending Mentor Acceptance</span>
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  // State 2: REJECTED (Mentor declined, waiting for admin to reassign)
  if (status === "MENTOR_REJECTED") {
    return (
      <>
        <PageHeader
          title="My Mentor"
          description="Mentor assignment status and communication."
        />
        <Card className="surface-card max-w-2xl mt-6 border-destructive/30">
          <CardHeader>
            <div className="flex items-center gap-2">
              <AlertCircle className="size-5 text-destructive" />
              <CardTitle className="text-xl">Your previous mentor request was declined.</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm leading-relaxed">
              Your previous mentor request was declined due to availability or capacity constraints. Your profile is awaiting another mentor assignment by the administrator.
            </p>
            <div className="pt-4 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-destructive" />
              <span>Status: Queued for Admin Reassignment</span>
            </div>
          </CardContent>
        </Card>
      </>
    );
  }

  // State 3: UNASSIGNED (No mentor assigned yet)
  if (status === "UNASSIGNED" || !mentor) {
    return (
      <>
        <PageHeader
          title="My Mentor"
          description="Mentor assignment status and communication."
        />
        <Card className="surface-card max-w-2xl mt-6">
          <CardHeader>
            <div className="flex items-center gap-2">
              <UserCheck className="size-5 text-primary" />
              <CardTitle className="text-xl">No mentor assigned yet</CardTitle>
            </div>
          </CardHeader>
          <CardContent className="space-y-4">
            <p className="text-muted-foreground text-sm leading-relaxed">
              You do not have an active mentor assigned yet. The platform administrator will match you with a verified mentor based on your career domain, goals, and skill interests.
            </p>
            <div className="pt-4 border-t border-border flex items-center gap-2 text-xs text-muted-foreground">
              <span className="size-2 rounded-full bg-muted-foreground" />
              <span>Make sure your profile is complete to expedite mentor matching.</span>
            </div>
            <Button variant="outline" size="sm" asChild>
              <Link to="/student/profile">Review My Profile</Link>
            </Button>
          </CardContent>
        </Card>
      </>
    );
  }

  // State 4: ACTIVE (Real Assigned Mentor)
  return (
    <>
      <PageHeader
        title="My Mentor"
        description="Your verified mentor details, domain expertise, and actions."
      />

      <div className="grid gap-6 lg:grid-cols-3 mt-6">
        {/* Mentor Profile Card */}
        <Card className="surface-card lg:col-span-2 border-primary/20 shadow-sm relative overflow-hidden">
          <div className="absolute top-0 left-0 w-full h-1 bg-primary" />
          <CardContent className="p-8">
            <div className="flex flex-wrap items-start gap-5">
              <Avatar className="size-16">
                <AvatarFallback className="bg-primary/10 text-xl font-bold text-primary">
                  {initials(mentor.name)}
                </AvatarFallback>
              </Avatar>

              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="text-2xl font-bold text-foreground">{mentor.name}</h3>
                  <Badge variant="default" className="bg-primary/15 text-primary hover:bg-primary/25 border-primary/20">
                    Active Mentor
                  </Badge>
                </div>
                <p className="text-sm font-medium text-muted-foreground mt-1">
                  {mentor.jobTitle} at {mentor.company}
                </p>
                {mentor.rating ? (
                  <p className="mt-1 flex items-center gap-1 text-sm font-medium text-warning">
                    <Star className="size-4 fill-warning text-warning" />
                    <span>{mentor.rating} rating</span>
                  </p>
                ) : null}
              </div>
            </div>

            {/* Mentor Info Grid */}
            <div className="mt-8 grid gap-4 sm:grid-cols-2">
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Domain</p>
                <p className="mt-1 text-sm font-semibold text-foreground">{mentor.domain || "—"}</p>
              </div>
              <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Experience</p>
                <p className="mt-1 text-sm font-semibold text-foreground">
                  {mentor.experience ? `${mentor.experience} years` : "—"}
                </p>
              </div>
              {mentor.city || mentor.country ? (
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Location</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">
                    {[mentor.city, mentor.country].filter(Boolean).join(", ")}
                  </p>
                </div>
              ) : null}
              {mentor.availability ? (
                <div className="rounded-xl border border-border/60 bg-muted/20 p-4">
                  <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Availability</p>
                  <p className="mt-1 text-sm font-semibold text-foreground">{mentor.availability}</p>
                </div>
              ) : null}
            </div>

            {/* Bio */}
            {mentor.bio ? (
              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">About</p>
                <p className="mt-2 text-sm text-muted-foreground leading-relaxed">{mentor.bio}</p>
              </div>
            ) : null}

            {/* Skills */}
            {mentor.skills && mentor.skills.length > 0 ? (
              <div className="mt-6">
                <p className="text-xs font-semibold uppercase tracking-wider text-muted-foreground mb-2">
                  Technical Expertise & Skills
                </p>
                <div className="flex flex-wrap gap-1.5">
                  {mentor.skills.map((s) => (
                    <Badge key={s} variant="secondary" className="font-normal text-xs">
                      {s}
                    </Badge>
                  ))}
                </div>
              </div>
            ) : null}
          </CardContent>
        </Card>

        {/* Action Panel */}
        <div className="space-y-6">
          <Card className="surface-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold">Mentorship Actions</CardTitle>
            </CardHeader>
            <CardContent className="space-y-3">
              <Button className="w-full shadow-sm" asChild>
                <Link to="/student/sessions">
                  <CalendarPlus className="mr-2 size-4" /> Schedule Session
                </Link>
              </Button>

              <Button variant="outline" className="w-full" asChild>
                <Link to="/student/messages">
                  <MessageSquare className="mr-2 size-4" /> Message Mentor
                </Link>
              </Button>

              {isRequestPending ? (
                <div className="rounded-lg border border-amber-500/30 bg-amber-500/10 p-3 text-xs text-amber-700 dark:text-amber-400">
                  <div className="flex items-center gap-1.5 font-semibold">
                    <Clock className="size-3.5" />
                    <span>Change Request in Progress</span>
                  </div>
                  <p className="mt-1 text-muted-foreground">
                    You have a pending request awaiting administrator review. Another request cannot be submitted until this is resolved.
                  </p>
                </div>
              ) : (
                <Button
                  variant="ghost"
                  className="w-full text-muted-foreground hover:text-foreground mt-2"
                  onClick={() => {
                    setConfirmStep(false);
                    setOpen(true);
                  }}
                >
                  <RefreshCcw className="mr-2 size-4" /> Request Mentor Change
                </Button>
              )}
            </CardContent>
          </Card>

          {/* Active / Recent Change Request Card */}
          {activeRequest && (
            <Card className="surface-card border-border/70 shadow-sm">
              <CardHeader className="pb-2">
                <div className="flex items-center justify-between">
                  <CardTitle className="text-sm font-semibold flex items-center gap-2">
                    <ShieldCheck className="size-4 text-primary" />
                    Mentor Change Status
                  </CardTitle>
                  <Badge
                    variant={
                      activeRequest.status === "APPROVED" || activeRequest.status === "COMPLETED"
                        ? "default"
                        : activeRequest.status === "REJECTED"
                        ? "destructive"
                        : "secondary"
                    }
                    className="text-xs"
                  >
                    {activeRequest.status === "PENDING" && "Under Admin Review"}
                    {activeRequest.status === "UNDER_REVIEW" && "In Review"}
                    {activeRequest.status === "APPROVED" && "Approved"}
                    {activeRequest.status === "COMPLETED" && "Reassigned"}
                    {activeRequest.status === "REJECTED" && "Declined"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent className="space-y-2.5 text-xs">
                <div>
                  <span className="text-muted-foreground">Reason:</span>
                  <p className="font-medium text-foreground">{activeRequest.reasonCategory}</p>
                </div>
                <div>
                  <span className="text-muted-foreground">Explanation:</span>
                  <p className="text-muted-foreground italic bg-muted/40 p-2 rounded border border-border/40 mt-0.5">
                    "{activeRequest.studentExplanation}"
                  </p>
                </div>
                {activeRequest.adminRemarks && (
                  <div>
                    <span className="text-muted-foreground">Admin Remarks:</span>
                    <p className="text-foreground font-medium bg-primary/5 p-2 rounded border border-primary/20 mt-0.5">
                      {activeRequest.adminRemarks}
                    </p>
                  </div>
                )}
                {activeRequest.newMentorName && (
                  <div className="p-2 rounded bg-emerald-500/10 border border-emerald-500/20 text-emerald-800 dark:text-emerald-300">
                    <span className="font-semibold">Reallocated Mentor:</span> {activeRequest.newMentorName}
                  </div>
                )}
                <div className="pt-1 text-[11px] text-muted-foreground">
                  Submitted: {new Date(activeRequest.requestedTimestamp).toLocaleDateString()}
                </div>
              </CardContent>
            </Card>
          )}
        </div>
      </div>

      {/* Change Mentor Dialog */}
      <Dialog open={open} onOpenChange={(o) => { if (!submittingChange) { setOpen(o); setConfirmStep(false); } }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>
              {confirmStep ? "Confirm Mentor Change Request" : "Request Mentor Change"}
            </DialogTitle>
            <DialogDescription>
              {confirmStep 
                ? "Please review your reason and explanation before submitting to administrators."
                : "Select a genuine reason and provide meaningful details for administrator review."}
            </DialogDescription>
          </DialogHeader>

          {!confirmStep ? (
            <div className="space-y-4 mt-2">
              <div>
                <Label className="mb-2 block font-medium text-sm">
                  Reason for Request <span className="text-destructive">*</span>
                </Label>
                <Select value={reason} onValueChange={setReason}>
                  <SelectTrigger className="w-full">
                    <SelectValue placeholder="Select a reason category" />
                  </SelectTrigger>
                  <SelectContent>
                    {reasons.map((r) => (
                      <SelectItem key={r} value={r}>
                        {r}
                      </SelectItem>
                    ))}
                  </SelectContent>
                </Select>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="block font-medium text-sm">
                    Explanation & Context <span className="text-destructive">*</span>
                  </Label>
                  <span className={`text-xs ${trimmedDetails.length < 15 ? "text-amber-500" : "text-muted-foreground"}`}>
                    {trimmedDetails.length}/1000 (min 15 chars)
                  </span>
                </div>
                <Textarea
                  value={details}
                  onChange={(e) => setDetails(e.target.value)}
                  maxLength={1000}
                  placeholder="Please describe specifically why you are requesting a new mentor and what guidance you need..."
                  className="min-h-[110px] resize-y text-sm"
                />
                {trimmedDetails.length > 0 && trimmedDetails.length < 15 && (
                  <p className="text-xs text-amber-600 mt-1">
                    Please provide at least {15 - trimmedDetails.length} more characters of meaningful context.
                  </p>
                )}
              </div>
            </div>
          ) : (
            <div className="space-y-3.5 mt-2 bg-muted/40 p-3.5 rounded-lg border text-sm">
              <div>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Selected Reason</span>
                <p className="font-medium text-foreground mt-0.5">{reason}</p>
              </div>
              <div>
                <span className="text-xs font-semibold text-muted-foreground uppercase tracking-wider">Your Explanation</span>
                <p className="text-muted-foreground mt-0.5 leading-relaxed bg-background p-2.5 rounded border border-border/60">
                  {trimmedDetails}
                </p>
              </div>
              <div className="rounded border border-amber-500/30 bg-amber-500/10 p-2.5 text-xs text-amber-700 dark:text-amber-300">
                Notice: Submitting this request will alert the platform administrators. Your previous mentorship history will remain preserved, and you will be matched with a verified mentor based on your career goals.
              </div>
            </div>
          )}

          <DialogFooter className="mt-4 flex sm:justify-between gap-2">
            {!confirmStep ? (
              <>
                <Button variant="outline" onClick={() => setOpen(false)}>
                  Cancel
                </Button>
                <Button
                  onClick={() => {
                    if (!reason) {
                      toast.error("Please select a valid reason.");
                      return;
                    }
                    if (trimmedDetails.length < 15) {
                      toast.error("Explanation must be at least 15 characters long.");
                      return;
                    }
                    setConfirmStep(true);
                  }}
                  disabled={!canSubmit}
                >
                  Review Request <ArrowRight className="ml-2 size-4" />
                </Button>
              </>
            ) : (
              <>
                <Button variant="outline" onClick={() => setConfirmStep(false)} disabled={submittingChange}>
                  Back to Edit
                </Button>
                <Button onClick={handleMentorChangeSubmit} disabled={submittingChange} className="bg-primary">
                  {submittingChange ? <Loader2 className="mr-2 size-4 animate-spin" /> : <CheckCircle2 className="mr-2 size-4" />}
                  Confirm & Submit
                </Button>
              </>
            )}
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}