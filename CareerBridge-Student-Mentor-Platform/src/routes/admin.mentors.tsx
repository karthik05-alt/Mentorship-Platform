import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Table, TableBody, TableCell, TableHead, TableHeader, TableRow } from "@/components/ui/table";
import { Sheet, SheetContent, SheetHeader, SheetTitle, SheetDescription } from "@/components/ui/sheet";
import {
  Dialog,
  DialogContent,
  DialogDescription,
  DialogFooter,
  DialogHeader,
  DialogTitle,
} from "@/components/ui/dialog";
import { PageHeader } from "@/components/common/PageHeader";
import { responseBand } from "@/utils/format";
import { toast } from "sonner";
import { Tabs, TabsContent, TabsList, TabsTrigger } from "@/components/ui/tabs";
import { Textarea } from "@/components/ui/textarea";
import { Select, SelectContent, SelectItem, SelectTrigger, SelectValue } from "@/components/ui/select";
import { Label } from "@/components/ui/label";
import { Eye, Trash2, ShieldBan, Loader2, AlertTriangle, Clock, RefreshCw, CheckCircle2, XCircle, ArrowRight, Star, UserPlus, Filter, ShieldCheck } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteMentorProfile } from "@/services/mentorService";

export const Route = createFileRoute("/admin/mentors")({
  head: () => ({
    meta: [
      { title: "Mentor Management — CareerBridge" },
      { name: "description", content: "Approve, suspend and monitor mentors including ratings and response times." },
      { property: "og:title", content: "Mentor Management — CareerBridge" },
      { property: "og:description", content: "Administer the mentor network." },
    ],
  }),
  component: AdminMentors,
});

function AdminMentors() {
  const queryClient = useQueryClient();
  const [selectedMentor, setSelectedMentor] = useState<any>(null);
  const [mentorToDelete, setMentorToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);

  const { data: dynamicMentors = [], isLoading } = useQuery({
    queryKey: ['mentors'],
    queryFn: async () => {
      const [mentorsRes, usersRes] = await Promise.all([
        fetch("http://localhost:8081/api/mentor-profiles"),
        fetch("http://localhost:8081/api/users")
      ]);
      if (!mentorsRes.ok || !usersRes.ok) throw new Error("Failed to fetch data");
      const mentors = await mentorsRes.json();
      const users = await usersRes.json();
      
      return mentors.map((m: any) => {
        const user = users.find((u: any) => u.id === m.userId) || {};
        return {
          ...m,
          databaseId: m.databaseId || m.id?.replace(/[^0-9]/g, ''),
          name: user.name || m.name || "Unknown",
          email: user.email || m.email || "Unknown",
          password: user.password || "N/A",
          domain: m.primaryDomain || m.domain,
          title: m.jobTitle || m.title,
          location: `${m.city || ''}, ${m.country || ''}`.replace(/^, | , $/g, ''),
          rating: m.averageRating || m.rating || 0,
          avgResponseHours: 12,
          rawData: { 
            techSkills: m.skills, 
            careerGoals: m.supportedCareerGoals,
            aboutYou: m.bio
          }
        };
      });
    }
  });

  const handleConfirmDeleteMentor = async () => {
    if (!mentorToDelete) return;
    const dbId = mentorToDelete.databaseId || String(mentorToDelete.id).replace(/[^0-9]/g, '');
    if (!dbId) {
      toast.error("Invalid mentor ID.");
      return;
    }

    setIsDeleting(true);
    try {
      const res = await deleteMentorProfile(dbId);
      toast.success(res.message || "Mentor deleted successfully.");
      setMentorToDelete(null);
      if (selectedMentor?.id === mentorToDelete.id) {
        setSelectedMentor(null);
      }
      queryClient.invalidateQueries({ queryKey: ['mentors'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    } catch (err: any) {
      const message = err.message || "Unable to delete this mentor.";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  const [activeTab, setActiveTab] = useState("mentors");
  const [selectedReqForReview, setSelectedReqForReview] = useState<any>(null);
  const [selectedReqForReassign, setSelectedReqForReassign] = useState<any>(null);
  const [reviewStatus, setReviewStatus] = useState<string>("APPROVED");
  const [reviewRemarks, setReviewRemarks] = useState<string>("");
  const [submittingReview, setSubmittingReview] = useState(false);
  const [submittingReassign, setSubmittingReassign] = useState(false);
  const [selectedNewMentorId, setSelectedNewMentorId] = useState<number | null>(null);
  const [reassignRemarks, setReassignRemarks] = useState<string>("");
  const [requestFilter, setRequestFilter] = useState<string>("ALL");

  // Fetch mentor change requests
  const { data: changeReqsData, isLoading: isLoadingRequests, refetch: refetchRequests } = useQuery({
    queryKey: ['admin-mentor-change-requests'],
    queryFn: async () => {
      const res = await fetch("http://localhost:8081/api/admin/mentor-change-requests", {
        headers: { "x-user-role": "ADMIN" }
      });
      if (!res.ok) throw new Error("Failed to fetch mentor change requests");
      return res.json();
    }
  });

  const changeRequests: any[] = changeReqsData?.requests || [];
  const pendingRequestsCount = changeRequests.filter(r => r.status === 'PENDING' || r.status === 'UNDER_REVIEW').length;

  const filteredRequests = changeRequests.filter(r => {
    if (requestFilter === "ALL") return true;
    if (requestFilter === "PENDING") return r.status === "PENDING" || r.status === "UNDER_REVIEW";
    return r.status === requestFilter;
  });

  // Query recommendations for reassignment dialog
  const reassignStudentId = selectedReqForReassign?.studentId;
  const { data: recommendationsData, isLoading: isLoadingRecs } = useQuery({
    queryKey: ['admin-recommendations', reassignStudentId],
    queryFn: async () => {
      if (!reassignStudentId) return null;
      const res = await fetch(`http://localhost:8081/api/admin/recommendations/${reassignStudentId}`);
      if (!res.ok) throw new Error("Failed to load recommendations");
      return res.json();
    },
    enabled: !!reassignStudentId
  });

  const recommendations: any[] = recommendationsData?.recommendations || [];

  const handleReviewSubmit = async () => {
    if (!selectedReqForReview) return;
    setSubmittingReview(true);
    try {
      const res = await fetch(`http://localhost:8081/api/admin/mentor-change-requests/${selectedReqForReview.id}/review`, {
        method: "PATCH",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": "ADMIN"
        },
        body: JSON.stringify({
          status: reviewStatus,
          adminRemarks: reviewRemarks.trim() || null
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to update review");
      toast.success(data.message || "Request updated successfully");
      setSelectedReqForReview(null);
      setReviewRemarks("");
      refetchRequests();
    } catch (err: any) {
      toast.error(err.message || "Failed to update review status");
    } finally {
      setSubmittingReview(false);
    }
  };

  const handleReassignSubmit = async () => {
    if (!selectedReqForReassign || !selectedNewMentorId) {
      toast.error("Please select a new mentor to reallocate.");
      return;
    }
    setSubmittingReassign(true);
    try {
      const res = await fetch(`http://localhost:8081/api/admin/mentor-change-requests/${selectedReqForReassign.id}/reassign`, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
          "x-user-role": "ADMIN"
        },
        body: JSON.stringify({
          newMentorId: selectedNewMentorId,
          adminRemarks: reassignRemarks.trim() || "Mentor reassignment approved and allocated by administrator."
        })
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.message || "Failed to reassign mentor");
      toast.success(data.message || "Mentor successfully reallocated!");
      setSelectedReqForReassign(null);
      setSelectedNewMentorId(null);
      setReassignRemarks("");
      refetchRequests();
      queryClient.invalidateQueries({ queryKey: ['mentors'] });
      queryClient.invalidateQueries({ queryKey: ['students'] });
    } catch (err: any) {
      toast.error(err.message || "Failed to reassign mentor");
    } finally {
      setSubmittingReassign(false);
    }
  };

  return (
    <>
      <PageHeader 
        title="Mentor Management" 
        description="Oversee mentors, manage change requests, and handle student reallocations." 
        action={<Button onClick={() => toast.success("Mentor invitation sent")}>Invite mentor</Button>} 
      />

      <Tabs value={activeTab} onValueChange={setActiveTab} className="space-y-4">
        <TabsList className="grid w-full max-w-md grid-cols-2">
          <TabsTrigger value="mentors" className="flex items-center gap-2">
            <span>Mentors Directory</span>
            <Badge variant="secondary" className="px-1.5 py-0.5 text-xs">
              {dynamicMentors.length}
            </Badge>
          </TabsTrigger>
          <TabsTrigger value="requests" className="flex items-center gap-2">
            <span>Change Requests</span>
            {pendingRequestsCount > 0 ? (
              <Badge variant="destructive" className="px-1.5 py-0.5 text-xs animate-pulse">
                {pendingRequestsCount} new
              </Badge>
            ) : (
              <Badge variant="outline" className="px-1.5 py-0.5 text-xs">
                {changeRequests.length}
              </Badge>
            )}
          </TabsTrigger>
        </TabsList>

        {/* Tab 1: Mentors Directory */}
        <TabsContent value="mentors" className="space-y-4">
          <Card className="surface-card">
            <CardContent className="overflow-x-auto p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Mentor</TableHead>
                    <TableHead>Company</TableHead>
                    <TableHead>Domain</TableHead>
                    <TableHead>Exp.</TableHead>
                    <TableHead>Rating</TableHead>
                    <TableHead>Response</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {dynamicMentors.map((m: any) => (
                    <TableRow key={m.id}>
                      <TableCell className="font-medium">{m.name}</TableCell>
                      <TableCell>{m.company || "Independent"}</TableCell>
                      <TableCell>{m.domain}</TableCell>
                      <TableCell>{m.experience ? `${m.experience} yrs` : "N/A"}</TableCell>
                      <TableCell>{m.rating ? `${m.rating} / 5` : "Unrated"}</TableCell>
                      <TableCell>
                        <Badge variant={responseBand(m.avgResponseHours) === "Fast" ? "default" : "secondary"}>
                          {responseBand(m.avgResponseHours)} · {m.avgResponseHours}h
                        </Badge>
                      </TableCell>
                      <TableCell className="space-x-1 text-right whitespace-nowrap">
                        <Button 
                          size="sm" 
                          variant="ghost" 
                          onClick={() => setSelectedMentor(m)}
                        >
                          <Eye className="size-4 mr-1.5" /> View Details
                        </Button>
                        <Button 
                          size="sm" 
                          variant="outline" 
                          className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20"
                          onClick={() => setMentorToDelete(m)}
                        >
                          <Trash2 className="size-4 mr-1.5" /> Delete
                        </Button>
                      </TableCell>
                    </TableRow>
                  ))}
                  {!isLoading && dynamicMentors.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center p-8 text-muted-foreground">
                        No mentors found.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>

        {/* Tab 2: Mentor Change Requests */}
        <TabsContent value="requests" className="space-y-4">
          {/* Filter Bar */}
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div className="flex flex-wrap items-center gap-1.5">
              {["ALL", "PENDING", "APPROVED", "COMPLETED", "REJECTED"].map((f) => (
                <Button
                  key={f}
                  size="sm"
                  variant={requestFilter === f ? "default" : "outline"}
                  onClick={() => setRequestFilter(f)}
                  className="text-xs h-8"
                >
                  {f === "ALL" && `All (${changeRequests.length})`}
                  {f === "PENDING" && `Pending / Under Review (${pendingRequestsCount})`}
                  {f === "APPROVED" && `Approved (${changeRequests.filter(r => r.status === "APPROVED").length})`}
                  {f === "COMPLETED" && `Completed (${changeRequests.filter(r => r.status === "COMPLETED").length})`}
                  {f === "REJECTED" && `Declined (${changeRequests.filter(r => r.status === "REJECTED").length})`}
                </Button>
              ))}
            </div>
            <Button size="sm" variant="outline" onClick={() => refetchRequests()}>
              <RefreshCw className="size-3.5 mr-1.5" /> Refresh
            </Button>
          </div>

          <Card className="surface-card">
            <CardContent className="overflow-x-auto p-0">
              <Table>
                <TableHeader>
                  <TableRow>
                    <TableHead>Student</TableHead>
                    <TableHead>Current Mentor</TableHead>
                    <TableHead>Reason Category</TableHead>
                    <TableHead>Student Explanation</TableHead>
                    <TableHead>History</TableHead>
                    <TableHead>Status</TableHead>
                    <TableHead className="text-right">Actions</TableHead>
                  </TableRow>
                </TableHeader>
                <TableBody>
                  {filteredRequests.map((r: any) => (
                    <TableRow key={r.id}>
                      <TableCell>
                        <div className="font-semibold text-foreground">{r.studentName}</div>
                        <div className="text-xs text-muted-foreground">{r.studentEmail}</div>
                        {r.college && <div className="text-[11px] text-muted-foreground/80">{r.college}</div>}
                      </TableCell>
                      <TableCell>
                        {r.currentMentorName ? (
                          <div>
                            <div className="font-medium text-foreground">{r.currentMentorName}</div>
                            <div className="text-xs text-muted-foreground">{r.currentMentorEmail}</div>
                          </div>
                        ) : (
                          <span className="text-muted-foreground text-xs italic">Unassigned</span>
                        )}
                      </TableCell>
                      <TableCell>
                        <Badge variant="outline" className="text-xs font-normal">
                          {r.reasonCategory}
                        </Badge>
                      </TableCell>
                      <TableCell className="max-w-[240px]">
                        <p className="text-xs text-muted-foreground line-clamp-2 leading-relaxed" title={r.studentExplanation}>
                          {r.studentExplanation}
                        </p>
                        <span className="text-[10px] text-muted-foreground/70 block mt-0.5">
                          {new Date(r.requestedTimestamp).toLocaleDateString()}
                        </span>
                      </TableCell>
                      <TableCell>
                        <div className="text-xs text-muted-foreground space-y-0.5">
                          <div>Sessions: <span className="font-medium text-foreground">{r.previousMentorshipInfo?.completedSessions ?? 0}</span></div>
                          <div>Interviews: <span className="font-medium text-foreground">{r.previousMentorshipInfo?.mockInterviews ?? 0}</span></div>
                        </div>
                      </TableCell>
                      <TableCell>
                        <Badge
                          variant={
                            r.status === "APPROVED" || r.status === "COMPLETED"
                              ? "default"
                              : r.status === "REJECTED"
                              ? "destructive"
                              : "secondary"
                          }
                          className="text-xs"
                        >
                          {r.status === "PENDING" && "Pending"}
                          {r.status === "UNDER_REVIEW" && "Under Review"}
                          {r.status === "APPROVED" && "Approved"}
                          {r.status === "COMPLETED" && "Completed"}
                          {r.status === "REJECTED" && "Declined"}
                        </Badge>
                        {r.newMentorName && (
                          <div className="text-[10px] text-emerald-600 dark:text-emerald-400 mt-1 font-medium">
                            New: {r.newMentorName}
                          </div>
                        )}
                      </TableCell>
                      <TableCell className="space-x-1.5 text-right whitespace-nowrap">
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() => {
                            setSelectedReqForReview(r);
                            setReviewStatus(r.status === "PENDING" ? "APPROVED" : r.status);
                            setReviewRemarks(r.adminRemarks || "");
                          }}
                        >
                          <ShieldCheck className="size-3.5 mr-1" /> Review
                        </Button>
                        {(r.status === "PENDING" || r.status === "UNDER_REVIEW" || r.status === "APPROVED") && (
                          <Button
                            size="sm"
                            variant="default"
                            className="bg-primary"
                            onClick={() => {
                              setSelectedReqForReassign(r);
                              setSelectedNewMentorId(null);
                              setReassignRemarks("");
                            }}
                          >
                            <UserPlus className="size-3.5 mr-1" /> Reallocate
                          </Button>
                        )}
                      </TableCell>
                    </TableRow>
                  ))}
                  {!isLoadingRequests && filteredRequests.length === 0 && (
                    <TableRow>
                      <TableCell colSpan={7} className="text-center p-8 text-muted-foreground">
                        No mentor change requests found matching this filter.
                      </TableCell>
                    </TableRow>
                  )}
                </TableBody>
              </Table>
            </CardContent>
          </Card>
        </TabsContent>
      </Tabs>

      {/* Admin Review Dialog */}
      <Dialog open={!!selectedReqForReview} onOpenChange={(o) => { if (!submittingReview && !o) setSelectedReqForReview(null); }}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle>Review Mentor Change Request</DialogTitle>
            <DialogDescription>
              Review student's reasons and set administrative status.
            </DialogDescription>
          </DialogHeader>

          {selectedReqForReview && (
            <div className="space-y-4 text-sm mt-2">
              <div className="rounded-lg bg-muted/40 p-3 border space-y-2">
                <div>
                  <span className="text-xs text-muted-foreground uppercase font-semibold">Student:</span>
                  <div className="font-semibold text-foreground">{selectedReqForReview.studentName} ({selectedReqForReview.studentEmail})</div>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground uppercase font-semibold">Current Mentor:</span>
                  <div className="text-foreground">{selectedReqForReview.currentMentorName || "None"}</div>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground uppercase font-semibold">Reason Category:</span>
                  <div className="text-foreground font-medium">{selectedReqForReview.reasonCategory}</div>
                </div>
                <div>
                  <span className="text-xs text-muted-foreground uppercase font-semibold">Explanation:</span>
                  <p className="text-muted-foreground italic bg-background p-2 rounded border mt-0.5">
                    "{selectedReqForReview.studentExplanation}"
                  </p>
                </div>
              </div>

              <div>
                <Label className="block mb-1.5 font-medium">Update Status</Label>
                <Select value={reviewStatus} onValueChange={setReviewStatus}>
                  <SelectTrigger className="w-full">
                    <SelectValue />
                  </SelectTrigger>
                  <SelectContent>
                    <SelectItem value="UNDER_REVIEW">Mark Under Review</SelectItem>
                    <SelectItem value="APPROVED">Approve (Proceed to Reassignment)</SelectItem>
                    <SelectItem value="REJECTED">Decline Request</SelectItem>
                  </SelectContent>
                </Select>
              </div>

              <div>
                <Label className="block mb-1.5 font-medium">Admin Remarks / Feedback</Label>
                <Textarea
                  value={reviewRemarks}
                  onChange={(e) => setReviewRemarks(e.target.value)}
                  placeholder="Provide internal notes or feedback visible to student..."
                  className="min-h-[80px]"
                />
              </div>
            </div>
          )}

          <DialogFooter className="mt-3">
            <Button variant="outline" onClick={() => setSelectedReqForReview(null)} disabled={submittingReview}>
              Cancel
            </Button>
            <Button onClick={handleReviewSubmit} disabled={submittingReview}>
              {submittingReview ? <Loader2 className="mr-2 size-4 animate-spin" /> : <CheckCircle2 className="mr-2 size-4" />}
              Save Review
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* Admin Reallocate Mentor Dialog with AI Matching Engine */}
      <Dialog open={!!selectedReqForReassign} onOpenChange={(o) => { if (!submittingReassign && !o) setSelectedReqForReassign(null); }}>
        <DialogContent className="sm:max-w-2xl max-h-[85vh] overflow-y-auto">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2">
              <UserPlus className="size-5 text-primary" />
              Reallocate Mentor for {selectedReqForReassign?.studentName}
            </DialogTitle>
            <DialogDescription>
              Select an eligible mentor recommended by the matching engine. The previous relationship history is preserved.
            </DialogDescription>
          </DialogHeader>

          {selectedReqForReassign && (
            <div className="space-y-4 mt-2">
              <div className="rounded-lg bg-muted/40 p-3 border text-xs grid grid-cols-2 gap-2">
                <div>
                  <span className="text-muted-foreground uppercase font-semibold">Student:</span> {selectedReqForReassign.studentName}
                </div>
                <div>
                  <span className="text-muted-foreground uppercase font-semibold">Previous Mentor:</span> {selectedReqForReassign.currentMentorName || "None"}
                </div>
                <div className="col-span-2">
                  <span className="text-muted-foreground uppercase font-semibold">Reason for Change:</span> {selectedReqForReassign.reasonCategory}
                </div>
              </div>

              <div>
                <div className="flex items-center justify-between mb-2">
                  <Label className="font-semibold text-sm">Recommended Verified Mentors</Label>
                  <span className="text-xs text-muted-foreground">Ranked by Domain, Skills & Capacity</span>
                </div>

                {isLoadingRecs ? (
                  <div className="flex items-center justify-center p-8">
                    <Loader2 className="size-6 animate-spin text-primary mr-2" />
                    <span className="text-sm text-muted-foreground">Calculating match scores...</span>
                  </div>
                ) : (
                  <div className="space-y-2.5 max-h-[260px] overflow-y-auto pr-1">
                    {recommendations.map((rec: any) => {
                      const isSelected = selectedNewMentorId === rec.mentorId;
                      const isCurrentMentor = rec.mentorId === selectedReqForReassign.currentMentorId;

                      return (
                        <div
                          key={rec.mentorId}
                          onClick={() => {
                            if (!isCurrentMentor) setSelectedNewMentorId(rec.mentorId);
                          }}
                          className={`p-3 rounded-lg border text-sm transition-all cursor-pointer ${
                            isCurrentMentor
                              ? "opacity-50 cursor-not-allowed bg-muted/30 border-dashed"
                              : isSelected
                              ? "border-primary bg-primary/10 shadow-sm ring-1 ring-primary"
                              : "border-border hover:border-primary/50 hover:bg-muted/20"
                          }`}
                        >
                          <div className="flex items-start justify-between">
                            <div>
                              <div className="flex items-center gap-2">
                                <span className="font-semibold text-foreground">{rec.name}</span>
                                {isCurrentMentor && (
                                  <Badge variant="outline" className="text-[10px] text-destructive border-destructive/30">
                                    Current Mentor
                                  </Badge>
                                )}
                                <Badge variant="secondary" className="text-xs">
                                  {rec.domain}
                                </Badge>
                              </div>
                              <div className="text-xs text-muted-foreground mt-0.5">
                                {rec.jobTitle} at {rec.company || "Independent"} · {rec.experience ? `${rec.experience} yrs exp` : ""}
                              </div>
                            </div>
                            <div className="text-right">
                              <Badge className="bg-primary/20 text-primary hover:bg-primary/30 border-primary/30">
                                {rec.matchScore}% Match
                              </Badge>
                            </div>
                          </div>

                          <div className="mt-2 flex flex-wrap gap-1.5 text-xs">
                            {rec.matchingFactors && (
                              <>
                                <span className="px-2 py-0.5 rounded bg-muted text-[11px] text-muted-foreground">
                                  Domain: {rec.matchingFactors.domainMatch ? "100%" : "Partial"}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-muted text-[11px] text-muted-foreground">
                                  Skills: {rec.matchingFactors.skillMatchScore ? `${rec.matchingFactors.skillMatchScore}%` : "60%"}
                                </span>
                                <span className="px-2 py-0.5 rounded bg-muted text-[11px] text-muted-foreground">
                                  Active Mentees: {rec.matchingFactors.currentMentees ?? 0}
                                </span>
                              </>
                            )}
                          </div>
                        </div>
                      );
                    })}

                    {recommendations.length === 0 && (
                      <p className="text-sm text-center text-muted-foreground p-4">
                        No active mentors found matching criteria.
                      </p>
                    )}
                  </div>
                )}
              </div>

              <div>
                <Label className="block mb-1.5 font-medium text-sm">Administrative Allocation Notes</Label>
                <Textarea
                  value={reassignRemarks}
                  onChange={(e) => setReassignRemarks(e.target.value)}
                  placeholder="Notes explaining allocation decision, shared with student and new mentor..."
                  className="min-h-[70px] text-sm"
                />
              </div>
            </div>
          )}

          <DialogFooter className="mt-4 flex sm:justify-between gap-2">
            <Button variant="outline" onClick={() => setSelectedReqForReassign(null)} disabled={submittingReassign}>
              Cancel
            </Button>
            <Button
              onClick={handleReassignSubmit}
              disabled={submittingReassign || !selectedNewMentorId}
              className="bg-primary"
            >
              {submittingReassign ? <Loader2 className="mr-2 size-4 animate-spin" /> : <CheckCircle2 className="mr-2 size-4" />}
              Confirm Reallocation
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>


      {/* Confirmation Dialog for Mentor Deletion */}
      <Dialog open={!!mentorToDelete} onOpenChange={(open) => !open && !isDeleting && setMentorToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" /> Delete Mentor?
            </DialogTitle>
            <DialogDescription>
              This will permanently remove this mentor's record from the database. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {mentorToDelete && (
            <div className="p-3 bg-muted/40 rounded-lg text-sm border my-2 space-y-1">
              <p className="font-semibold text-foreground">{mentorToDelete.name}</p>
              <p className="text-xs text-muted-foreground">{mentorToDelete.email} · {mentorToDelete.title || mentorToDelete.jobTitle} at {mentorToDelete.company}</p>
              {mentorToDelete.domain && (
                <p className="text-xs text-primary font-medium">Domain: {mentorToDelete.domain}</p>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button 
              variant="outline" 
              onClick={() => setMentorToDelete(null)} 
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleConfirmDeleteMentor} 
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="size-4 animate-spin mr-2" /> : <Trash2 className="size-4 mr-2" />}
              Delete Mentor
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Mentor Details Sheet */}
      <Sheet open={!!selectedMentor} onOpenChange={(open) => !open && setSelectedMentor(null)}>
        <SheetContent className="w-[400px] sm:w-[540px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Mentor Details</SheetTitle>
            <SheetDescription>Registration information for {selectedMentor?.name}</SheetDescription>
          </SheetHeader>
          {selectedMentor && (
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Full Name</div>
                  <div>{selectedMentor.name}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Email</div>
                  <div>{selectedMentor.email || selectedMentor.rawData?.email || "N/A"}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Company</div>
                  <div>{selectedMentor.company || "Independent"}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Job Title</div>
                  <div>{selectedMentor.title || selectedMentor.jobTitle}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Domain</div>
                  <div>{selectedMentor.domain}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Experience</div>
                  <div>{selectedMentor.experience}</div>
                </div>
                <div className="col-span-2">
                  <div className="font-semibold text-slate-500 mb-1">Location</div>
                  <div>{selectedMentor.location || "Not specified"}</div>
                </div>
              </div>

              {selectedMentor.rawData && (
                <>
                  <div className="border-t pt-4">
                    <h4 className="font-semibold mb-3">Skills & Expertise</h4>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(selectedMentor.rawData.techSkills)
                        ? selectedMentor.rawData.techSkills
                        : (typeof selectedMentor.rawData.techSkills === 'string' ? selectedMentor.rawData.techSkills.split(',') : [])
                      ).map((skill: string) => (
                        <Badge key={skill} variant="secondary">{skill.trim()}</Badge>
                      ))}
                      {!selectedMentor.rawData.techSkills?.length && <span className="text-sm text-slate-500">None specified</span>}
                    </div>
                  </div>
                  <div className="border-t pt-4">
                    <h4 className="font-semibold mb-3">Can Support With</h4>
                    <ul className="list-disc pl-5 text-sm space-y-1 text-slate-700">
                      {(Array.isArray(selectedMentor.rawData.careerGoals)
                        ? selectedMentor.rawData.careerGoals
                        : (typeof selectedMentor.rawData.careerGoals === 'string' ? selectedMentor.rawData.careerGoals.split(',') : [])
                      ).map((item: string) => (
                        <li key={item}>{item.trim()}</li>
                      ))}
                      {!selectedMentor.rawData.careerGoals?.length && <span className="text-slate-500">None specified</span>}
                    </ul>
                  </div>
                </>
              )}

              <div className="pt-6 border-t mt-6 flex justify-between items-center">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedMentor(null)}
                >
                  Close
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => {
                    const mentor = selectedMentor;
                    setSelectedMentor(null);
                    setMentorToDelete(mentor);
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  <Trash2 className="size-4 mr-2" /> Delete Mentor
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

export default AdminMentors;
