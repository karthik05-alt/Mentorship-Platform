import { createFileRoute } from "@tanstack/react-router";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { useState } from "react";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { ScrollArea } from "@/components/ui/scroll-area";
import { PageHeader } from "@/components/common/PageHeader";
import { UserPlus, Cpu, User, ArrowRight, CheckCircle2, Loader2, Star, Briefcase, Award, Clock } from "lucide-react";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/matching")({
  head: () => ({
    meta: [
      { title: "Mentor Matching — CareerBridge" },
      { name: "description", content: "Review AI recommended mentor matches and assign them." },
    ],
  }),
  component: AdminMatching,
});

function AdminMatching() {
  const queryClient = useQueryClient();

  // 1. Fetch real students strictly from backend MySQL API
  const { data: dynamicStudents = [], isLoading: isLoadingStudents } = useQuery({
    queryKey: ['students'],
    queryFn: async () => {
      const res = await fetch("http://localhost:8081/api/student-profiles");
      if (!res.ok) throw new Error("Failed to fetch students from MySQL");
      return res.json();
    }
  });

  const pendingStudents = dynamicStudents.filter((s: any) => s.status === "Pending" || !s.status);
  
  // 2. Selected student state initialized to null (no fake or hardcoded student)
  const [selectedStudentId, setSelectedStudentId] = useState<string | null>(null);
  const [assigned, setAssigned] = useState<string[]>([]);

  const selectedStudent = dynamicStudents.find((s: any) => s.id === selectedStudentId);

  // Safely extract database ID from frontend formatted ID (e.g., "s1" -> 1)
  // NEVER fallback to "1" or default an invalid ID
  const getDatabaseId = (id: string | null): number | null => {
    if (!id) return null;
    const digits = id.replace(/[^0-9]/g, '');
    if (!digits) return null;
    const parsed = parseInt(digits, 10);
    return isNaN(parsed) ? null : parsed;
  };

  const studentDbId = getDatabaseId(selectedStudentId);

  // 3. Recommendation query strictly depending on selectedStudentId
  const {
    data: recommendationsData,
    isLoading: isLoadingRecommendations,
    isError: isRecommendationsError,
    error: recommendationsError
  } = useQuery({
    queryKey: ['recommendations', selectedStudentId],
    queryFn: async () => {
      if (!studentDbId) {
        throw new Error("Invalid student ID for recommendation");
      }
      const res = await fetch(`http://localhost:8081/api/admin/recommendations/${studentDbId}`, {
        headers: { 'x-user-role': 'ADMIN' }
      });
      if (!res.ok) {
        const errorBody = await res.json().catch(() => ({}));
        throw new Error(errorBody.message || "Unable to load mentor recommendations.");
      }
      return res.json();
    },
    enabled: !!selectedStudentId && studentDbId !== null
  });

  // Safe recommendations array parsing
  const recommendations: any[] = recommendationsData?.recommendations || [];

  // Assign Mentor handler
  const handleAssign = async (mentor: any) => {
    if (!studentDbId) {
      toast.error("Invalid student ID. Cannot assign mentor.");
      return;
    }

    const mentorDbId = typeof mentor.mentorId === 'number'
      ? mentor.mentorId
      : parseInt(String(mentor.mentorId).replace(/[^0-9]/g, ''), 10);

    if (isNaN(mentorDbId)) {
      toast.error("Invalid mentor ID. Cannot assign mentor.");
      return;
    }

    try {
      const res = await fetch('http://localhost:8081/api/admin/mentorships/assign', {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          'x-user-role': 'ADMIN'
        },
        body: JSON.stringify({
          studentId: studentDbId,
          mentorId: mentorDbId
        })
      });

      if (res.ok) {
        toast.success(`Mentor assigned! Mentorship request sent to ${mentor.name}.`);
        if (selectedStudentId) {
          setAssigned((prev) => [...prev, selectedStudentId]);
        }
        queryClient.invalidateQueries({ queryKey: ['students'] });
        queryClient.invalidateQueries({ queryKey: ['recommendations'] });
      } else {
        const errData = await res.json().catch(() => ({}));
        toast.error(errData.error || errData.message || "Failed to assign mentor");
      }
    } catch (e: any) {
      toast.error("Failed to assign mentor: " + e.message);
    }
  };

  return (
    <>
      <PageHeader 
        title="Mentor Matching" 
        description="Review weighted recommendation engine matches and pair students with verified mentors." 
      />

      <div className="grid grid-cols-1 lg:grid-cols-3 gap-6 mt-6">
        {/* Left Column: Real Students from MySQL */}
        <div className="flex flex-col gap-4">
          <h2 className="text-sm font-semibold uppercase tracking-wide text-muted-foreground flex items-center gap-2">
            <UserPlus className="size-4" /> Pending Students ({pendingStudents.length})
          </h2>
          <ScrollArea className="h-[650px]">
            <div className="flex flex-col gap-3 pr-4">
              {isLoadingStudents && (
                <div className="flex items-center justify-center p-8 gap-2 text-muted-foreground">
                  <Loader2 className="size-4 animate-spin text-primary" />
                  <span>Loading students from MySQL...</span>
                </div>
              )}
              {!isLoadingStudents && pendingStudents.map((student: any) => (
                <Card 
                  key={student.id} 
                  className={`cursor-pointer transition-all border ${
                    selectedStudentId === student.id ? "ring-2 ring-primary border-primary bg-primary/5" : "hover:bg-muted/50"
                  } ${assigned.includes(student.id) ? "opacity-50" : ""}`}
                  onClick={() => setSelectedStudentId(student.id)}
                >
                  <CardContent className="p-4">
                    <div className="flex justify-between items-start">
                      <div>
                        <p className="font-semibold text-foreground">{student.name}</p>
                        <p className="text-xs text-muted-foreground mt-0.5">{student.careerGoal}</p>
                        <p className="text-xs text-primary/80 font-medium mt-1">{student.domain}</p>
                      </div>
                      {assigned.includes(student.id) && <CheckCircle2 className="size-5 text-green-500 shrink-0" />}
                    </div>
                    <div className="mt-3 flex flex-wrap gap-1.5">
                      {(Array.isArray(student.skills) ? student.skills : (typeof student.skills === 'string' ? student.skills.split(',') : [])).slice(0, 3).map((s: string) => (
                        <Badge key={s} variant="secondary" className="text-[11px] px-2 py-0.5">{s.trim()}</Badge>
                      ))}
                    </div>
                  </CardContent>
                </Card>
              ))}
              {!isLoadingStudents && pendingStudents.length === 0 && (
                <div className="text-center p-8 text-muted-foreground border border-dashed rounded-xl">
                  No pending requests found in MySQL database.
                </div>
              )}
            </div>
          </ScrollArea>
        </div>

        {/* Right Column: Recommendation Engine */}
        <div className="lg:col-span-2">
          {!selectedStudentId ? (
            <div className="h-full min-h-[400px] flex items-center justify-center text-muted-foreground border border-dashed rounded-xl p-12 text-center text-base">
              Select a student to view mentor recommendations.
            </div>
          ) : isLoadingRecommendations ? (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-muted-foreground border border-dashed rounded-xl p-12 gap-3">
              <Loader2 className="size-8 animate-spin text-primary" />
              <p className="text-base font-medium">Analyzing mentor compatibility...</p>
            </div>
          ) : isRecommendationsError ? (
            <div className="h-full min-h-[400px] flex flex-col items-center justify-center text-destructive border border-dashed border-destructive/30 rounded-xl p-12 text-center gap-2">
              <p className="font-semibold text-base">Unable to load mentor recommendations.</p>
              <p className="text-xs text-muted-foreground">{recommendationsError instanceof Error ? recommendationsError.message : ""}</p>
            </div>
          ) : selectedStudent ? (
            <Card className="surface-card h-full border-primary/20 shadow-lg">
              <CardHeader className="bg-primary/5 border-b border-primary/10 rounded-t-xl pb-5">
                <div className="flex flex-col sm:flex-row sm:items-center justify-between gap-3">
                  <div>
                    <CardTitle className="text-xl flex items-center gap-2">
                      <Cpu className="size-5 text-primary" /> Recommendation Engine
                    </CardTitle>
                    <CardDescription className="mt-1 text-sm text-foreground/80">
                      Top 5 Matches for <span className="font-semibold text-primary">{selectedStudent.name}</span>
                    </CardDescription>
                  </div>
                  <div className="flex items-center gap-2 bg-background p-2 px-3.5 rounded-full border shadow-sm w-fit">
                    <User className="size-4 text-muted-foreground" />
                    <span className="text-xs font-semibold">{selectedStudent.domain}</span>
                  </div>
                </div>
              </CardHeader>
              <CardContent className="p-0">
                <div className="divide-y divide-border/50">
                  {recommendations.length === 0 ? (
                    <div className="p-12 text-center text-muted-foreground">
                      No eligible mentors are currently available.
                    </div>
                  ) : (
                    recommendations.map((mentor: any, index: number) => {
                      const matchPct = mentor.matchScore !== undefined 
                        ? Number(mentor.matchScore) 
                        : (mentor.matchPercentage !== undefined ? Number(mentor.matchPercentage) : 0);
                      const displayRating = mentor.hasRating && mentor.rating 
                        ? `${mentor.rating} / 5` 
                        : "No ratings yet";
                      const matchingSkillsList = mentor.matchedSkills || mentor.matchingSkills || [];
                      const reasonsList = mentor.reasons || [];

                      return (
                        <div key={mentor.mentorId} className="p-6 hover:bg-muted/20 transition-colors flex flex-col gap-4">
                          <div className="flex flex-col sm:flex-row sm:items-start justify-between gap-4">
                            {/* Rank and Match Score Badge */}
                            <div className="flex items-center gap-4">
                              <div className="flex flex-col items-center justify-center bg-background rounded-xl border border-primary/20 p-3 shadow-sm w-20 shrink-0">
                                <span className="text-[10px] font-semibold text-muted-foreground uppercase tracking-wider">
                                  Rank {index + 1}
                                </span>
                                <span className="text-xl font-bold text-primary">
                                  {matchPct.toFixed(1)}%
                                </span>
                              </div>

                              {/* Mentor Header Info */}
                              <div>
                                <h3 className="font-semibold text-lg text-foreground flex items-center gap-2">
                                  {mentor.name}
                                </h3>
                                <p className="text-sm text-muted-foreground flex items-center gap-1.5 mt-0.5">
                                  <Briefcase className="size-3.5 text-muted-foreground/70" />
                                  <span>{mentor.title}</span>
                                  {mentor.company && (
                                    <>
                                      <span>·</span>
                                      <span className="font-medium text-foreground">{mentor.company}</span>
                                    </>
                                  )}
                                </p>
                              </div>
                            </div>

                            {/* Status & Rating Badges */}
                            <div className="flex flex-wrap sm:flex-col sm:items-end gap-1.5">
                              <Badge variant="outline" className="bg-background text-xs font-medium">
                                <Clock className="size-3 mr-1 text-muted-foreground" />
                                {mentor.availability || "Available"}
                              </Badge>
                              <div className="flex items-center gap-1 text-xs text-muted-foreground bg-muted/50 px-2 py-1 rounded">
                                <Star className="size-3 text-amber-500 fill-amber-500" />
                                <span className="font-medium text-foreground">{displayRating}</span>
                              </div>
                            </div>
                          </div>

                          {/* Domain & Experience Details */}
                          <div className="grid grid-cols-1 sm:grid-cols-2 gap-3 text-xs bg-muted/30 p-3 rounded-lg border border-border/50">
                            <div>
                              <span className="text-muted-foreground">Domain: </span>
                              <span className="font-medium text-foreground">{mentor.domain || "General"}</span>
                            </div>
                            <div>
                              <span className="text-muted-foreground">Experience: </span>
                              <span className="font-medium text-foreground">{mentor.experience || "Not specified"}</span>
                            </div>
                          </div>

                          {/* Matching Skills */}
                          {matchingSkillsList.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">
                                Matching Skills
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {matchingSkillsList.map((skill: string) => (
                                  <Badge key={skill} variant="secondary" className="text-xs bg-primary/10 text-primary border-primary/20">
                                    {skill}
                                  </Badge>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Recommendation Reasons */}
                          {reasonsList.length > 0 && (
                            <div>
                              <p className="text-xs font-semibold text-muted-foreground mb-1.5 uppercase tracking-wide">
                                Recommendation Reasons
                              </p>
                              <div className="flex flex-wrap gap-1.5">
                                {reasonsList.map((reason: string) => (
                                  <span key={reason} className="text-xs bg-secondary text-secondary-foreground px-2.5 py-1 rounded-md font-medium">
                                    ✓ {reason}
                                  </span>
                                ))}
                              </div>
                            </div>
                          )}

                          {/* Action Buttons */}
                          <div className="flex items-center justify-end gap-3 pt-2 border-t border-border/40">
                            <Button 
                              variant="outline" 
                              size="sm" 
                              onClick={() => toast.info(`Viewing ${mentor.name}'s profile...`)}
                            >
                              View Profile
                            </Button>
                            <Button 
                              size="sm" 
                              onClick={() => handleAssign(mentor)}
                              disabled={assigned.includes(selectedStudent.id)}
                              className="bg-primary hover:bg-primary/90 text-primary-foreground shadow-sm"
                            >
                              {assigned.includes(selectedStudent.id) ? "Assigned" : "Assign Mentor"}
                              <ArrowRight className="ml-1.5 size-3.5" />
                            </Button>
                          </div>
                        </div>
                      );
                    })
                  )}
                </div>
              </CardContent>
            </Card>
          ) : null}
        </div>
      </div>
    </>
  );
}
export default AdminMatching;
