import { createFileRoute } from "@tanstack/react-router";
import { useState } from "react";
import { Card, CardContent } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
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
import { getMentor } from "@/data/mockData";
import { formatDate } from "@/utils/format";
import { Eye, Trash2, Loader2, AlertTriangle } from "lucide-react";
import { useQuery, useQueryClient } from "@tanstack/react-query";
import { deleteStudentProfile } from "@/services/studentService";
import { toast } from "sonner";

export const Route = createFileRoute("/admin/students")({
  head: () => ({
    meta: [
      { title: "Student Management — CareerBridge" },
      { name: "description", content: "Search, review and manage every student enrolled in the mentorship program." },
      { property: "og:title", content: "Student Management — CareerBridge" },
      { property: "og:description", content: "Administer student records." },
    ],
  }),
  component: AdminStudents,
});

function AdminStudents() {
  const [q, setQ] = useState("");
  const queryClient = useQueryClient();
  const [selectedStudent, setSelectedStudent] = useState<any>(null);
  const [studentToDelete, setStudentToDelete] = useState<any>(null);
  const [isDeleting, setIsDeleting] = useState(false);
  
  const { data: dynamicStudents = [], isLoading } = useQuery({
    queryKey: ['students'],
    queryFn: async () => {
      const [profilesRes, usersRes] = await Promise.all([
        fetch("http://localhost:8081/api/student-profiles"),
        fetch("http://localhost:8081/api/users")
      ]);
      if (!profilesRes.ok || !usersRes.ok) throw new Error("Failed to fetch data");
      const profiles = await profilesRes.json();
      const users = await usersRes.json();
      
      return profiles.map((p: any) => {
        const user = users.find((u: any) => u.id === p.userId) || {};
        return {
          ...p,
          databaseId: p.databaseId || p.id?.replace(/[^0-9]/g, ''),
          name: user.name || p.name || "Unknown",
          email: user.email || p.email || "Unknown",
          password: user.password || "N/A",
          joined: user.createdAt || new Date().toISOString(),
          status: "Active",
          careerGoal: p.primaryCareerGoal || p.careerGoal,
          domain: p.primaryCareerDomain || p.domain,
          year: p.currentYear || p.year,
          rawData: { techSkills: p.primarySkills || p.skills, helpWith: p.mentorshipNeeds }
        };
      });
    }
  });

  const list = dynamicStudents.filter((s: any) => 
    (s.name?.toLowerCase().includes(q.toLowerCase()) || 
     s.college?.toLowerCase().includes(q.toLowerCase()))
  );

  const handleConfirmDeleteStudent = async () => {
    if (!studentToDelete) return;
    const dbId = studentToDelete.databaseId || String(studentToDelete.id).replace(/[^0-9]/g, '');
    if (!dbId) {
      toast.error("Invalid student ID.");
      return;
    }

    setIsDeleting(true);
    try {
      const res = await deleteStudentProfile(dbId);
      toast.success(res.message || "Student deleted successfully.");
      setStudentToDelete(null);
      if (selectedStudent?.id === studentToDelete.id) {
        setSelectedStudent(null);
      }
      queryClient.invalidateQueries({ queryKey: ['students'] });
      queryClient.invalidateQueries({ queryKey: ['admin-stats'] });
    } catch (err: any) {
      const message = err.message || "Unable to delete this student.";
      toast.error(message);
    } finally {
      setIsDeleting(false);
    }
  };

  return (
    <>
      <PageHeader 
        title="Students" 
        description={`${dynamicStudents.length} students enrolled in MySQL`} 
        action={
          <Input 
            value={q} 
            onChange={(e) => setQ(e.target.value)} 
            placeholder="Search students" 
            className="w-64" 
          />
        } 
      />
      
      <Card className="surface-card">
        <CardContent className="overflow-x-auto p-0">
          <Table>
            <TableHeader>
              <TableRow>
                <TableHead>Name</TableHead>
                <TableHead>College</TableHead>
                <TableHead>Mentor</TableHead>
                <TableHead>Goal</TableHead>
                <TableHead>Joined</TableHead>
                <TableHead>Status</TableHead>
                <TableHead className="text-right">Actions</TableHead>
              </TableRow>
            </TableHeader>
            <TableBody>
              {list.map((s: any) => (
                <TableRow key={s.id}>
                  <TableCell className="font-medium">{s.name}</TableCell>
                  <TableCell>{s.college}</TableCell>
                  <TableCell>{getMentor(s.mentorId)?.name || "Unassigned"}</TableCell>
                  <TableCell className="max-w-52 truncate">{s.careerGoal}</TableCell>
                  <TableCell>{formatDate(s.joined)}</TableCell>
                  <TableCell>
                    <Badge variant={s.status === "Active" ? "default" : s.status === "Completed" ? "secondary" : "outline"}>
                      {s.status}
                    </Badge>
                  </TableCell>
                  <TableCell className="text-right whitespace-nowrap space-x-1">
                    <Button 
                      size="sm" 
                      variant="ghost" 
                      onClick={() => setSelectedStudent(s)}
                    >
                      <Eye className="size-4 mr-1.5" /> View Details
                    </Button>
                    <Button 
                      size="sm" 
                      variant="outline" 
                      className="text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20"
                      onClick={() => setStudentToDelete(s)}
                    >
                      <Trash2 className="size-4 mr-1.5" /> Delete
                    </Button>
                  </TableCell>
                </TableRow>
              ))}
              {!isLoading && list.length === 0 && (
                <TableRow>
                  <TableCell colSpan={7} className="text-center p-8 text-muted-foreground">
                    No students found.
                  </TableCell>
                </TableRow>
              )}
            </TableBody>
          </Table>
        </CardContent>
      </Card>

      {/* Confirmation Dialog for Student Deletion */}
      <Dialog open={!!studentToDelete} onOpenChange={(open) => !open && !isDeleting && setStudentToDelete(null)}>
        <DialogContent className="sm:max-w-md">
          <DialogHeader>
            <DialogTitle className="flex items-center gap-2 text-destructive">
              <AlertTriangle className="size-5" /> Delete Student?
            </DialogTitle>
            <DialogDescription>
              This will permanently remove this student's record from the database. This action cannot be undone.
            </DialogDescription>
          </DialogHeader>

          {studentToDelete && (
            <div className="p-3 bg-muted/40 rounded-lg text-sm border my-2 space-y-1">
              <p className="font-semibold text-foreground">{studentToDelete.name}</p>
              <p className="text-xs text-muted-foreground">{studentToDelete.email} · {studentToDelete.college}</p>
              {studentToDelete.careerGoal && (
                <p className="text-xs text-primary font-medium">Goal: {studentToDelete.careerGoal}</p>
              )}
            </div>
          )}

          <DialogFooter className="gap-2 sm:gap-0 mt-3">
            <Button 
              variant="outline" 
              onClick={() => setStudentToDelete(null)} 
              disabled={isDeleting}
            >
              Cancel
            </Button>
            <Button 
              variant="destructive" 
              onClick={handleConfirmDeleteStudent} 
              disabled={isDeleting}
              className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
            >
              {isDeleting ? <Loader2 className="size-4 animate-spin mr-2" /> : <Trash2 className="size-4 mr-2" />}
              Delete Student
            </Button>
          </DialogFooter>
        </DialogContent>
      </Dialog>

      {/* View Student Details Sheet */}
      <Sheet open={!!selectedStudent} onOpenChange={(open) => !open && setSelectedStudent(null)}>
        <SheetContent className="w-[400px] sm:w-[540px] overflow-y-auto">
          <SheetHeader>
            <SheetTitle>Student Details</SheetTitle>
            <SheetDescription>Registration information for {selectedStudent?.name}</SheetDescription>
          </SheetHeader>
          {selectedStudent && (
            <div className="mt-6 space-y-6">
              <div className="grid grid-cols-2 gap-4 text-sm">
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Full Name</div>
                  <div>{selectedStudent.name}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Email</div>
                  <div>{selectedStudent.email}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">College</div>
                  <div>{selectedStudent.college}</div>
                </div>
                <div>
                  <div className="font-semibold text-slate-500 mb-1">Year</div>
                  <div>{selectedStudent.year}</div>
                </div>
                <div className="col-span-2">
                  <div className="font-semibold text-slate-500 mb-1">Career Goal</div>
                  <div>{selectedStudent.careerGoal}</div>
                </div>
                <div className="col-span-2">
                  <div className="font-semibold text-slate-500 mb-1">Domain</div>
                  <div>{selectedStudent.domain}</div>
                </div>
              </div>
              
              {selectedStudent.rawData && (
                <>
                  <div className="border-t pt-4">
                    <h4 className="font-semibold mb-3">Skills</h4>
                    <div className="flex flex-wrap gap-2">
                      {(Array.isArray(selectedStudent.rawData.techSkills) 
                        ? selectedStudent.rawData.techSkills 
                        : (typeof selectedStudent.rawData.techSkills === 'string' ? selectedStudent.rawData.techSkills.split(',') : [])
                      ).map((skill: string) => (
                        <Badge key={skill} variant="secondary">{skill.trim()}</Badge>
                      ))}
                    </div>
                  </div>
                </>
              )}

              <div className="pt-6 border-t mt-6 flex justify-between items-center">
                <Button 
                  variant="outline" 
                  onClick={() => setSelectedStudent(null)}
                >
                  Close
                </Button>
                <Button 
                  variant="destructive" 
                  onClick={() => {
                    const student = selectedStudent;
                    setSelectedStudent(null);
                    setStudentToDelete(student);
                  }}
                  className="bg-destructive text-destructive-foreground hover:bg-destructive/90"
                >
                  <Trash2 className="size-4 mr-2" /> Delete Student
                </Button>
              </div>
            </div>
          )}
        </SheetContent>
      </Sheet>
    </>
  );
}

export default AdminStudents;
