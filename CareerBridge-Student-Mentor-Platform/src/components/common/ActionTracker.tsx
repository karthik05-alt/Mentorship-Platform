import { useState } from "react";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle, CardDescription } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Badge } from "@/components/ui/badge";
import { Input } from "@/components/ui/input";
import { Textarea } from "@/components/ui/textarea";
import { Label } from "@/components/ui/label";
import { Dialog, DialogContent, DialogDescription, DialogFooter, DialogHeader, DialogTitle, DialogTrigger } from "@/components/ui/dialog";
import { CheckCircle2, Circle, Clock, Plus, Trash2, Calendar, Target, Loader2, AlertCircle } from "lucide-react";
import { toast } from "sonner";
import { formatDate } from "@/utils/format";
import {
  getMentorshipActions,
  createMentorshipAction,
  updateActionItemStatus,
  deleteActionItem,
  type ActionItem
} from "@/services/communicationService";

interface ActionTrackerProps {
  studentId?: number;
  mentorId?: number;
  mentorshipId?: number;
  currentUserId: number;
  currentUserRole: "STUDENT" | "MENTOR";
  title?: string;
  description?: string;
}

export function ActionTracker({
  studentId,
  mentorId,
  mentorshipId,
  currentUserId,
  currentUserRole,
  title = "Mentorship Action Tracker",
  description = "Shared progress checklist between student and mentor persisted in MySQL."
}: ActionTrackerProps) {
  const queryClient = useQueryClient();
  const [filter, setFilter] = useState<"ALL" | "TODO" | "IN_PROGRESS" | "COMPLETED">("ALL");
  const [isDialogOpen, setIsDialogOpen] = useState(false);
  const [newTitle, setNewTitle] = useState("");
  const [newDescription, setNewDescription] = useState("");
  const [newDueDate, setNewDueDate] = useState("");
  const [assignedTo, setAssignedTo] = useState<"STUDENT" | "MENTOR">("STUDENT");

  const queryKey = ["mentorship-actions", studentId, mentorId, mentorshipId];

  const { data: actions = [], isLoading, isError } = useQuery<ActionItem[]>({
    queryKey,
    queryFn: () => getMentorshipActions({ student_id: studentId, mentor_id: mentorId, mentorship_id: mentorshipId }),
    enabled: Boolean(studentId || mentorId || mentorshipId),
    refetchInterval: 5000
  });

  const createMutation = useMutation({
    mutationFn: () => {
      if (!newTitle.trim()) throw new Error("Title is required");
      return createMentorshipAction({
        mentorship_id: mentorshipId || 0,
        student_id: studentId || 0,
        mentor_id: mentorId || 0,
        title: newTitle.trim(),
        description: newDescription.trim() || undefined,
        created_by_role: currentUserRole,
        created_by_id: currentUserId,
        assigned_to_role: assignedTo,
        due_date: newDueDate || undefined
      });
    },
    onSuccess: () => {
      toast.success("Action item added successfully.");
      setIsDialogOpen(false);
      setNewTitle("");
      setNewDescription("");
      setNewDueDate("");
      queryClient.invalidateQueries({ queryKey });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to create action item");
    }
  });

  const statusMutation = useMutation({
    mutationFn: ({ id, status }: { id: number; status: "TODO" | "IN_PROGRESS" | "COMPLETED" }) =>
      updateActionItemStatus(id, status),
    onSuccess: () => {
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      toast.error("Failed to update status");
    }
  });

  const deleteMutation = useMutation({
    mutationFn: (id: number) => deleteActionItem(id),
    onSuccess: () => {
      toast.success("Action item deleted.");
      queryClient.invalidateQueries({ queryKey });
    },
    onError: () => {
      toast.error("Failed to delete action item");
    }
  });

  const filteredActions = actions.filter((item) => {
    if (filter === "ALL") return true;
    return item.status === filter;
  });

  const todoCount = actions.filter((a) => a.status === "TODO").length;
  const inProgressCount = actions.filter((a) => a.status === "IN_PROGRESS").length;
  const completedCount = actions.filter((a) => a.status === "COMPLETED").length;

  return (
    <Card className="surface-card border shadow-xs">
      <CardHeader className="flex flex-col sm:flex-row sm:items-center sm:justify-between pb-3 gap-2">
        <div>
          <CardTitle className="text-base flex items-center gap-2">
            <Target className="size-4 text-primary" /> {title}
          </CardTitle>
          <CardDescription className="text-xs">{description}</CardDescription>
        </div>

        <Dialog open={isDialogOpen} onOpenChange={setIsDialogOpen}>
          <DialogTrigger asChild>
            <Button size="sm" className="gap-1.5 shrink-0">
              <Plus className="size-3.5" /> Add Action Item
            </Button>
          </DialogTrigger>
          <DialogContent className="sm:max-w-md">
            <DialogHeader>
              <DialogTitle>Add Action Item</DialogTitle>
              <DialogDescription>
                Assign a tangible goal or preparation task to track until completion.
              </DialogDescription>
            </DialogHeader>
            <div className="space-y-3 py-2 text-sm">
              <div>
                <Label className="mb-1 block">Title / Goal *</Label>
                <Input
                  placeholder="e.g. Revise System Architecture diagrams"
                  value={newTitle}
                  onChange={(e) => setNewTitle(e.target.value)}
                />
              </div>
              <div>
                <Label className="mb-1 block">Description & Resources</Label>
                <Textarea
                  placeholder="Specific details, steps, or reading materials..."
                  rows={3}
                  value={newDescription}
                  onChange={(e) => setNewDescription(e.target.value)}
                />
              </div>
              <div className="grid grid-cols-2 gap-3">
                <div>
                  <Label className="mb-1 block">Assigned Participant</Label>
                  <select
                    className="w-full rounded-md border border-input bg-background px-3 py-2 text-xs"
                    value={assignedTo}
                    onChange={(e) => setAssignedTo(e.target.value as any)}
                  >
                    <option value="STUDENT">Student</option>
                    <option value="MENTOR">Mentor</option>
                  </select>
                </div>
                <div>
                  <Label className="mb-1 block">Due Date (Optional)</Label>
                  <Input
                    type="date"
                    value={newDueDate}
                    onChange={(e) => setNewDueDate(e.target.value)}
                  />
                </div>
              </div>
            </div>
            <DialogFooter>
              <Button variant="outline" size="sm" onClick={() => setIsDialogOpen(false)}>
                Cancel
              </Button>
              <Button
                size="sm"
                onClick={() => createMutation.mutate()}
                disabled={createMutation.isPending || !newTitle.trim()}
              >
                {createMutation.isPending ? <Loader2 className="size-3.5 animate-spin" /> : "Save Action"}
              </Button>
            </DialogFooter>
          </DialogContent>
        </Dialog>
      </CardHeader>

      <CardContent className="space-y-3">
        {/* Filter Pills */}
        <div className="flex flex-wrap gap-1.5 border-b pb-2.5">
          <Button
            variant={filter === "ALL" ? "default" : "ghost"}
            size="sm"
            className="h-7 text-xs px-2.5"
            onClick={() => setFilter("ALL")}
          >
            All ({actions.length})
          </Button>
          <Button
            variant={filter === "TODO" ? "default" : "ghost"}
            size="sm"
            className="h-7 text-xs px-2.5"
            onClick={() => setFilter("TODO")}
          >
            To Do ({todoCount})
          </Button>
          <Button
            variant={filter === "IN_PROGRESS" ? "default" : "ghost"}
            size="sm"
            className="h-7 text-xs px-2.5"
            onClick={() => setFilter("IN_PROGRESS")}
          >
            In Progress ({inProgressCount})
          </Button>
          <Button
            variant={filter === "COMPLETED" ? "default" : "ghost"}
            size="sm"
            className="h-7 text-xs px-2.5"
            onClick={() => setFilter("COMPLETED")}
          >
            Completed ({completedCount})
          </Button>
        </div>

        {/* Action Items List */}
        {isLoading ? (
          <div className="flex h-32 items-center justify-center text-xs text-muted-foreground gap-2">
            <Loader2 className="size-4 animate-spin text-primary" /> Loading action items...
          </div>
        ) : isError ? (
          <div className="p-4 text-center text-xs text-destructive flex items-center justify-center gap-2">
            <AlertCircle className="size-4" /> Failed to load action tracker records.
          </div>
        ) : filteredActions.length > 0 ? (
          <div className="space-y-2">
            {filteredActions.map((item) => {
              const isCompleted = item.status === "COMPLETED";
              const isInProgress = item.status === "IN_PROGRESS";

              return (
                <div
                  key={item.id}
                  className={`flex items-start justify-between p-3 rounded-xl border transition-all ${
                    isCompleted ? "bg-muted/30 border-border opacity-70" : "bg-card border-border hover:border-primary/30"
                  }`}
                >
                  <div className="flex items-start gap-3 min-w-0 flex-1">
                    <button
                      onClick={() =>
                        statusMutation.mutate({
                          id: item.id,
                          status: isCompleted ? "TODO" : isInProgress ? "COMPLETED" : "IN_PROGRESS"
                        })
                      }
                      className="mt-0.5 text-muted-foreground hover:text-primary transition-colors shrink-0"
                      title="Click to toggle status"
                    >
                      {isCompleted ? (
                        <CheckCircle2 className="size-5 text-emerald-500" />
                      ) : isInProgress ? (
                        <Clock className="size-5 text-amber-500 animate-pulse" />
                      ) : (
                        <Circle className="size-5 text-muted-foreground/60" />
                      )}
                    </button>

                    <div className="min-w-0 flex-1">
                      <div className="flex flex-wrap items-center gap-2">
                        <p className={`text-sm font-semibold truncate ${isCompleted ? "line-through text-muted-foreground" : "text-foreground"}`}>
                          {item.title}
                        </p>
                        <Badge
                          variant={isCompleted ? "secondary" : isInProgress ? "default" : "outline"}
                          className="text-[10px] px-1.5 py-0"
                        >
                          {item.status.replace("_", " ")}
                        </Badge>
                        <Badge variant="outline" className="text-[10px] text-muted-foreground px-1.5 py-0">
                          For {item.assigned_to_role}
                        </Badge>
                      </div>

                      {item.description ? (
                        <p className="text-xs text-muted-foreground mt-1 leading-relaxed">
                          {item.description}
                        </p>
                      ) : null}

                      <div className="flex flex-wrap items-center gap-3 mt-2 text-[11px] text-muted-foreground/80">
                        {item.due_date ? (
                          <span className="flex items-center gap-1 font-medium text-foreground">
                            <Calendar className="size-3" /> Due {formatDate(item.due_date)}
                          </span>
                        ) : null}
                        <span>Created by {item.created_by_role}</span>
                      </div>
                    </div>
                  </div>

                  <div className="flex items-center gap-1 ml-3 shrink-0">
                    <select
                      className="text-xs border rounded-md px-1.5 py-1 bg-background text-foreground"
                      value={item.status}
                      onChange={(e) =>
                        statusMutation.mutate({
                          id: item.id,
                          status: e.target.value as any
                        })
                      }
                    >
                      <option value="TODO">To Do</option>
                      <option value="IN_PROGRESS">In Progress</option>
                      <option value="COMPLETED">Completed</option>
                    </select>
                    <Button
                      variant="ghost"
                      size="icon"
                      className="size-7 text-muted-foreground hover:text-destructive"
                      onClick={() => deleteMutation.mutate(item.id)}
                    >
                      <Trash2 className="size-3.5" />
                    </Button>
                  </div>
                </div>
              );
            })}
          </div>
        ) : (
          <div className="text-center py-8 text-xs text-muted-foreground border border-dashed rounded-xl p-4">
            No action items found for this filter. Click &ldquo;Add Action Item&rdquo; above to create one.
          </div>
        )}
      </CardContent>
    </Card>
  );
}
