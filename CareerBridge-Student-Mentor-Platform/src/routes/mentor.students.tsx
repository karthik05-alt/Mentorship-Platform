import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle } from "@/components/ui/dialog";
import { PageHeader } from "@/components/common/PageHeader";
import { initials, formatDate } from "@/utils/format";
import { Loader2, Mail, Phone, BookOpen, School, MessageSquare, AlertCircle, RefreshCw } from "lucide-react";
import { fetchMentorStudents, type MentorStudent } from "@/services/mentorDashboardService";
import { ActionTracker } from "@/components/common/ActionTracker";

export const Route = createFileRoute("/mentor/students")({
  head: () => ({
    meta: [
      { title: "My Students — CareerBridge" },
      { name: "description", content: "All students assigned to you with progress, goals and mentoring details." },
      { property: "og:title", content: "My Students — CareerBridge" },
      { property: "og:description", content: "Manage the students you mentor." },
    ],
  }),
  component: MentorStudents,
});

function MentorStudents() {
  const { user } = useAuth();
  const navigate = useNavigate();
  const backendMentorId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";
  const [selectedStudent, setSelectedStudent] = useState<MentorStudent | null>(null);

  const { data: students = [], isLoading, isError, error, refetch } = useQuery<MentorStudent[]>({
    queryKey: ["mentor-students", backendMentorId],
    queryFn: () => fetchMentorStudents(backendMentorId),
    enabled: !!backendMentorId
  });

  return (
    <>
      <PageHeader
        title="My Students"
        description="Assigned mentees actively enrolled under your mentorship program from MySQL."
      />

      {isLoading ? (
        <div className="flex h-64 items-center justify-center text-muted-foreground gap-2">
          <Loader2 className="size-6 animate-spin text-primary" />
          <span>Loading mentees...</span>
        </div>
      ) : isError ? (
        <div className="flex flex-col items-center justify-center p-12 text-center border rounded-2xl bg-card my-6">
          <AlertCircle className="size-10 text-destructive mb-2" />
          <h3 className="font-semibold">Unable to load students</h3>
          <p className="text-xs text-muted-foreground mt-1">
            {error instanceof Error ? error.message : "Error connecting to backend."}
          </p>
          <Button onClick={() => refetch()} variant="outline" size="sm" className="mt-4 gap-1.5">
            <RefreshCw className="size-3.5" /> Retry
          </Button>
        </div>
      ) : students.length > 0 ? (
        <>
          <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 mt-6">
          {students.map((s) => (
            <Card key={s.mentorship_id || s.student_id} className="surface-card surface-card-hover border shadow-xs flex flex-col justify-between">
              <CardContent className="p-5">
                <div className="flex items-center gap-3">
                  <Avatar className="size-11">
                    <AvatarFallback className="bg-primary/10 text-primary font-semibold">
                      {initials(s.student_name)}
                    </AvatarFallback>
                  </Avatar>
                  <div className="min-w-0 flex-1">
                    <p className="truncate font-semibold text-foreground">{s.student_name}</p>
                    <p className="truncate text-xs text-muted-foreground">{s.college ? `${s.college} · ` : ""}{s.year || ""}</p>
                  </div>
                  <Badge variant="outline" className="bg-green-50 text-green-700 border-green-200 text-xs shrink-0">
                    Active
                  </Badge>
                </div>

                <div className="mt-4 space-y-1.5 text-xs text-muted-foreground bg-muted/30 p-3 rounded-lg border border-border/50">
                  <div className="flex items-center gap-1.5">
                    <BookOpen className="size-3.5 text-primary shrink-0" />
                    <span className="font-medium text-foreground">{s.careerGoal || "Assigned Student"}</span>
                  </div>
                  {s.domain && (
                    <div className="pl-5 text-muted-foreground">
                      Domain: <span className="font-medium text-foreground">{s.domain}</span>
                    </div>
                  )}
                  {s.student_email && (
                    <div className="flex items-center gap-1.5 pl-0.5 pt-1 text-[11px]">
                      <Mail className="size-3 text-muted-foreground shrink-0" />
                      <span>{s.student_email}</span>
                    </div>
                  )}
                  {s.phone && (
                    <div className="flex items-center gap-1.5 pl-0.5 text-[11px]">
                      <Phone className="size-3 text-muted-foreground shrink-0" />
                      <span>{s.phone}</span>
                    </div>
                  )}
                </div>

                {s.skills && s.skills.length > 0 && (
                  <div className="flex flex-wrap gap-1 mt-3">
                    {s.skills.slice(0, 3).map((skill, idx) => (
                      <span key={idx} className="px-2 py-0.5 text-[10px] rounded bg-muted text-muted-foreground border">
                        {skill}
                      </span>
                    ))}
                    {s.skills.length > 3 && (
                      <span className="text-[10px] text-muted-foreground self-center">
                        +{s.skills.length - 3}
                      </span>
                    )}
                  </div>
                )}

                <div className="mt-4 flex gap-2">
                  <Button size="sm" variant="outline" className="flex-1 text-xs" onClick={() => setSelectedStudent(s)}>
                    View Details
                  </Button>
                  <Button
                    size="sm"
                    className="flex-1 text-xs gap-1"
                    onClick={() => navigate({ to: "/mentor/messages" })}
                  >
                    <MessageSquare className="size-3" /> Message
                  </Button>
                </div>
              </CardContent>
            </Card>
          ))}
        </div>

        <div className="mt-8">
          <ActionTracker
            mentorId={Number(backendMentorId)}
            currentUserId={user?.id || 0}
            currentUserRole="MENTOR"
            title="Mentorship Action Tracker"
            description="Track student progress, follow-up tasks, and assignments across all your mentees."
          />
        </div>
        </>
      ) : (
        <div className="text-center p-12 text-muted-foreground border border-dashed rounded-2xl bg-card my-6">
          <BookOpen className="size-12 mx-auto text-muted-foreground/40 mb-3" />
          <h3 className="font-semibold text-foreground text-base">No active mentees yet</h3>
          <p className="text-xs text-muted-foreground mt-1 max-w-sm mx-auto">
            When you accept student mentorship requests on your dashboard, your assigned students will appear here.
          </p>
          <Button variant="outline" size="sm" className="mt-4" asChild>
            <Link to="/mentor">Return to Dashboard</Link>
          </Button>
        </div>
      )}

      {/* Student Details Dialog */}
      <Dialog open={!!selectedStudent} onOpenChange={(open) => !open && setSelectedStudent(null)}>
        <DialogContent className="sm:max-w-lg">
          <DialogHeader>
            <div className="flex items-center gap-3">
              <Avatar className="size-12">
                <AvatarFallback className="bg-primary/10 text-primary font-semibold text-base">
                  {initials(selectedStudent?.student_name || "")}
                </AvatarFallback>
              </Avatar>
              <div>
                <DialogTitle>{selectedStudent?.student_name}</DialogTitle>
                <DialogDescription>{selectedStudent?.student_email}</DialogDescription>
              </div>
            </div>
          </DialogHeader>

          <div className="space-y-3 py-2 text-sm">
            <div className="grid grid-cols-2 gap-2 p-3 rounded-lg bg-muted/40 text-xs">
              <div>
                <p className="text-muted-foreground">Career Goal</p>
                <p className="font-semibold text-foreground">{selectedStudent?.careerGoal || "Not specified"}</p>
              </div>
              <div>
                <p className="text-muted-foreground">Primary Domain</p>
                <p className="font-semibold text-foreground">{selectedStudent?.domain || "Not specified"}</p>
              </div>
              <div className="mt-2">
                <p className="text-muted-foreground">College / University</p>
                <p className="font-semibold text-foreground">{selectedStudent?.college || "Not specified"}</p>
              </div>
              <div className="mt-2">
                <p className="text-muted-foreground">Department & Year</p>
                <p className="font-semibold text-foreground">
                  {selectedStudent?.department || ""} {selectedStudent?.year ? `(${selectedStudent.year})` : ""}
                </p>
              </div>
              {selectedStudent?.start_date && (
                <div className="mt-2 col-span-2">
                  <p className="text-muted-foreground">Mentorship Start Date</p>
                  <p className="font-semibold text-foreground">{formatDate(selectedStudent.start_date)}</p>
                </div>
              )}
            </div>

            <div>
              <p className="text-xs font-semibold text-muted-foreground mb-1.5">Technical Skills</p>
              {selectedStudent?.skills && selectedStudent.skills.length > 0 ? (
                <div className="flex flex-wrap gap-1.5">
                  {selectedStudent.skills.map((skill, idx) => (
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

          <DialogFooter className="gap-2 sm:justify-between">
            <Button
              variant="default"
              size="sm"
              className="gap-1.5"
              onClick={() => {
                setSelectedStudent(null);
                navigate({ to: "/mentor/messages" });
              }}
            >
              <MessageSquare className="size-3.5" /> Start Conversation
            </Button>
            <Button variant="outline" size="sm" onClick={() => setSelectedStudent(null)}>
              Close
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>
    </>
  );
}

export default MentorStudents;
