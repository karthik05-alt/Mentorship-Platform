import { createFileRoute } from "@tanstack/react-router";
import { useState, useEffect } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useQuery, useMutation, useQueryClient } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Textarea } from "@/components/ui/textarea";
import { Badge } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { PageHeader } from "@/components/common/PageHeader";
import { initials } from "@/utils/format";
import { toast } from "sonner";
import { Loader2, FileText, Upload, AlertCircle, RefreshCw, CheckCircle2 } from "lucide-react";
import {
  getStudentProfile,
  updateStudentProfile,
  uploadStudentResume,
  type StudentProfileData
} from "@/services/studentDashboardService";

export const Route = createFileRoute("/student/profile")({
  head: () => ({
    meta: [
      { title: "My Profile — CareerBridge" },
      { name: "description", content: "Manage your personal information, education, career goals, skills, and resume." },
      { property: "og:title", content: "My Profile — CareerBridge" },
      { property: "og:description", content: "Keep your student profile up to date." },
    ],
  }),
  component: ProfilePage,
});

function ProfilePage() {
  const { user } = useAuth();
  const queryClient = useQueryClient();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const {
    data: profile,
    isLoading,
    isError,
    error,
    refetch
  } = useQuery<StudentProfileData>({
    queryKey: ["student-profile", studentId],
    queryFn: () => getStudentProfile(studentId),
    enabled: !!studentId,
  });

  const [form, setForm] = useState({
    name: "",
    email: "",
    phone: "",
    college: "",
    department: "",
    degree: "",
    currentYear: "",
    expectedGraduationYear: "",
    primaryCareerDomain: "",
    secondaryCareerDomain: "",
    primaryCareerGoal: "",
    country: "",
    linkedinUrl: "",
    resumeUrl: ""
  });

  const [skills, setSkills] = useState<string[]>([]);
  const [newSkill, setNewSkill] = useState("");

  useEffect(() => {
    if (profile) {
      setForm({
        name: profile.name || "",
        email: profile.email || "",
        phone: profile.phone || "",
        college: profile.college || "",
        department: profile.department || "",
        degree: profile.degree || "",
        currentYear: profile.currentYear || "",
        expectedGraduationYear: profile.expectedGraduationYear ? String(profile.expectedGraduationYear) : "",
        primaryCareerDomain: profile.primaryCareerDomain || "",
        secondaryCareerDomain: profile.secondaryCareerDomain || "",
        primaryCareerGoal: profile.primaryCareerGoal || "",
        country: profile.country || "",
        linkedinUrl: profile.linkedinUrl || "",
        resumeUrl: profile.resumeUrl || ""
      });
      setSkills(profile.skills || []);
    }
  }, [profile]);

  const updateMutation = useMutation({
    mutationFn: (updatedData: Partial<StudentProfileData>) =>
      updateStudentProfile(studentId, updatedData),
    onSuccess: () => {
      toast.success("Profile saved successfully to database");
      queryClient.invalidateQueries({ queryKey: ["student-profile", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-dashboard", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update profile");
    }
  });

  const resumeMutation = useMutation({
    mutationFn: (url: string) => uploadStudentResume(studentId, url),
    onSuccess: (res) => {
      toast.success("Resume updated successfully");
      setForm(f => ({ ...f, resumeUrl: res.resumeUrl }));
      queryClient.invalidateQueries({ queryKey: ["student-profile", studentId] });
      queryClient.invalidateQueries({ queryKey: ["student-dashboard", studentId] });
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to save resume");
    }
  });

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Loading your profile from database...</span>
      </div>
    );
  }

  if (isError || !profile) {
    return (
      <div className="space-y-6">
        <PageHeader title="My Profile" description="Manage your student account and mentorship profile." />
        <Card className="surface-card border-destructive/30 p-8 text-center">
          <AlertCircle className="mx-auto size-10 text-destructive mb-3" />
          <h3 className="text-lg font-semibold">Unable to load your profile</h3>
          <p className="mt-1 text-sm text-muted-foreground">
            {error instanceof Error ? error.message : "Failed to connect to the backend API."}
          </p>
          <Button onClick={() => refetch()} variant="outline" className="mt-4">
            <RefreshCw className="mr-2 size-4" /> Try Again
          </Button>
        </Card>
      </div>
    );
  }

  // Calculate actual completeness
  const requiredFields = [
    form.name,
    form.email,
    form.phone,
    form.college,
    form.department,
    form.currentYear,
    form.primaryCareerDomain,
    form.primaryCareerGoal,
    skills.length > 0 ? "hasSkills" : "",
    form.resumeUrl
  ];
  const filledCount = requiredFields.filter(Boolean).length;
  const completeness = Math.round((filledCount / requiredFields.length) * 100);

  const handleSubmit = (e: React.FormEvent) => {
    e.preventDefault();
    updateMutation.mutate({
      name: form.name,
      phone: form.phone,
      college: form.college,
      department: form.department,
      degree: form.degree,
      currentYear: form.currentYear,
      expectedGraduationYear: form.expectedGraduationYear ? parseInt(form.expectedGraduationYear, 10) : null,
      primaryCareerDomain: form.primaryCareerDomain,
      secondaryCareerDomain: form.secondaryCareerDomain,
      primaryCareerGoal: form.primaryCareerGoal,
      country: form.country,
      linkedinUrl: form.linkedinUrl,
      skills: skills
    });
  };

  const handleResumeSimulatedUpload = () => {
    const filename = `resume_${form.name.toLowerCase().replace(/\s+/g, '_')}_${Date.now()}.pdf`;
    const simulatedPath = `/uploads/resumes/${filename}`;
    resumeMutation.mutate(simulatedPath);
  };

  return (
    <>
      <PageHeader
        title="My Profile"
        description="All profile details are saved directly to MySQL. Completeness drives matching and mentor review."
      />

      <div className="grid gap-6 lg:grid-cols-3">
        {/* Main Profile Form */}
        <Card className="surface-card lg:col-span-2">
          <CardHeader>
            <CardTitle className="text-base font-semibold">Profile Information</CardTitle>
          </CardHeader>
          <CardContent>
            <form className="space-y-6" onSubmit={handleSubmit}>
              {/* Section 1: Personal Information */}
              <div>
                <h4 className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">1. Personal Information</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label className="mb-1.5 block">Full Name</Label>
                    <Input
                      value={form.name}
                      onChange={(e) => setForm(f => ({ ...f, name: e.target.value }))}
                      placeholder="e.g. Rahul Sharma"
                      required
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block">Email Address</Label>
                    <Input
                      value={form.email}
                      disabled
                      className="bg-muted cursor-not-allowed opacity-80"
                    />
                    <p className="text-[11px] text-muted-foreground mt-1">Managed via Account Settings</p>
                  </div>
                  <div>
                    <Label className="mb-1.5 block">Phone Number</Label>
                    <Input
                      value={form.phone}
                      onChange={(e) => setForm(f => ({ ...f, phone: e.target.value }))}
                      placeholder="e.g. +91 9876543210"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block">Country / Location</Label>
                    <Input
                      value={form.country}
                      onChange={(e) => setForm(f => ({ ...f, country: e.target.value }))}
                      placeholder="e.g. India"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="mb-1.5 block">LinkedIn URL</Label>
                    <Input
                      value={form.linkedinUrl}
                      onChange={(e) => setForm(f => ({ ...f, linkedinUrl: e.target.value }))}
                      placeholder="https://linkedin.com/in/username"
                    />
                  </div>
                </div>
              </div>

              {/* Section 2: Education */}
              <div className="pt-4 border-t border-border">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">2. Education</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div className="sm:col-span-2">
                    <Label className="mb-1.5 block">College / University</Label>
                    <Input
                      value={form.college}
                      onChange={(e) => setForm(f => ({ ...f, college: e.target.value }))}
                      placeholder="e.g. PSG College of Technology"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block">Department / Major</Label>
                    <Input
                      value={form.department}
                      onChange={(e) => setForm(f => ({ ...f, department: e.target.value }))}
                      placeholder="e.g. Computer Science and Engineering"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block">Degree</Label>
                    <Input
                      value={form.degree}
                      onChange={(e) => setForm(f => ({ ...f, degree: e.target.value }))}
                      placeholder="e.g. B.Tech / B.E."
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block">Current Year</Label>
                    <Input
                      value={form.currentYear}
                      onChange={(e) => setForm(f => ({ ...f, currentYear: e.target.value }))}
                      placeholder="e.g. Final Year / 3rd Year"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block">Expected Graduation Year</Label>
                    <Input
                      type="number"
                      value={form.expectedGraduationYear}
                      onChange={(e) => setForm(f => ({ ...f, expectedGraduationYear: e.target.value }))}
                      placeholder="e.g. 2027"
                    />
                  </div>
                </div>
              </div>

              {/* Section 3: Career & Goals */}
              <div className="pt-4 border-t border-border">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">3. Career & Domain</h4>
                <div className="grid gap-4 sm:grid-cols-2">
                  <div>
                    <Label className="mb-1.5 block">Primary Career Domain</Label>
                    <Input
                      value={form.primaryCareerDomain}
                      onChange={(e) => setForm(f => ({ ...f, primaryCareerDomain: e.target.value }))}
                      placeholder="e.g. Artificial Intelligence"
                    />
                  </div>
                  <div>
                    <Label className="mb-1.5 block">Secondary Career Domain</Label>
                    <Input
                      value={form.secondaryCareerDomain}
                      onChange={(e) => setForm(f => ({ ...f, secondaryCareerDomain: e.target.value }))}
                      placeholder="e.g. Data Science"
                    />
                  </div>
                  <div className="sm:col-span-2">
                    <Label className="mb-1.5 block">Primary Career Goal</Label>
                    <Textarea
                      rows={3}
                      value={form.primaryCareerGoal}
                      onChange={(e) => setForm(f => ({ ...f, primaryCareerGoal: e.target.value }))}
                      placeholder="Describe your target job role, aspirational companies, or key skills you want to master..."
                    />
                  </div>
                </div>
              </div>

              {/* Section 4: Skills */}
              <div className="pt-4 border-t border-border">
                <h4 className="text-sm font-semibold uppercase tracking-wider text-primary mb-3">4. Skills (from Database)</h4>
                <div className="flex flex-wrap gap-1.5 mb-3">
                  {skills.length > 0 ? (
                    skills.map((s) => (
                      <Badge
                        key={s}
                        variant="secondary"
                        className="cursor-pointer font-normal hover:bg-destructive/20 hover:text-destructive transition-colors"
                        onClick={() => {
                          setSkills(skills.filter(x => x !== s));
                          toast.info(`Removed ${s}`);
                        }}
                      >
                        {s} ×
                      </Badge>
                    ))
                  ) : (
                    <p className="text-xs text-muted-foreground">No skills added yet.</p>
                  )}
                </div>
                <div className="flex gap-2 max-w-md">
                  <Input
                    value={newSkill}
                    onChange={(e) => setNewSkill(e.target.value)}
                    placeholder="Add a new skill (e.g. PyTorch, React, SQL)"
                    onKeyDown={(e) => {
                      if (e.key === "Enter") {
                        e.preventDefault();
                        if (newSkill.trim() && !skills.includes(newSkill.trim())) {
                          setSkills([...skills, newSkill.trim()]);
                          setNewSkill("");
                        }
                      }
                    }}
                  />
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      if (newSkill.trim() && !skills.includes(newSkill.trim())) {
                        setSkills([...skills, newSkill.trim()]);
                        setNewSkill("");
                      }
                    }}
                  >
                    Add
                  </Button>
                </div>
              </div>

              <div className="pt-4">
                <Button type="submit" disabled={updateMutation.isPending}>
                  {updateMutation.isPending ? <Loader2 className="mr-2 size-4 animate-spin" /> : null}
                  Save Profile Changes
                </Button>
              </div>
            </form>
          </CardContent>
        </Card>

        {/* Right Sidebar: Profile Snapshot & Resume */}
        <div className="space-y-6">
          {/* Profile Card */}
          <Card className="surface-card">
            <CardContent className="p-6 text-center">
              <Avatar className="mx-auto size-20">
                <AvatarFallback className="bg-primary/10 text-xl font-bold text-primary">
                  {initials(form.name || "Student")}
                </AvatarFallback>
              </Avatar>
              <h3 className="mt-4 text-lg font-bold text-foreground">{form.name || "Student"}</h3>
              <p className="text-xs text-muted-foreground">{form.email}</p>
              <p className="mt-1 text-xs text-primary font-medium">
                {form.primaryCareerDomain || "Domain Pending"}
              </p>
              {form.college ? (
                <p className="mt-1 text-xs text-muted-foreground">{form.college}</p>
              ) : null}

              <div className="mt-6 border-t border-border pt-4 text-left">
                <div className="flex justify-between items-center mb-1">
                  <span className="text-xs font-semibold uppercase tracking-wide text-muted-foreground">
                    Profile Completeness
                  </span>
                  <span className="text-xs font-bold text-primary">{completeness}%</span>
                </div>
                <Progress value={completeness} className="h-2" />
                <p className="mt-2 text-[11px] text-muted-foreground">
                  {completeness === 100
                    ? "Your profile is fully complete!"
                    : `${10 - filledCount} recommended field(s) remaining for maximum match precision.`}
                </p>
              </div>
            </CardContent>
          </Card>

          {/* Resume Management Card */}
          <Card className="surface-card">
            <CardHeader className="pb-3">
              <CardTitle className="text-base font-semibold flex items-center gap-2">
                <FileText className="size-4 text-primary" />
                <span>Resume Management</span>
              </CardTitle>
            </CardHeader>
            <CardContent className="space-y-4">
              {form.resumeUrl ? (
                <div className="rounded-xl border border-border p-4 bg-muted/20">
                  <div className="flex items-center gap-2">
                    <CheckCircle2 className="size-4 text-primary shrink-0" />
                    <div className="min-w-0 flex-1">
                      <p className="text-xs font-semibold text-foreground truncate">
                        {form.resumeUrl.split("/").pop() || "Student_Resume.pdf"}
                      </p>
                      <p className="text-[11px] text-muted-foreground">Stored on server</p>
                    </div>
                  </div>
                  <div className="mt-3 flex gap-2">
                    <Button
                      size="sm"
                      variant="outline"
                      className="flex-1 text-xs"
                      onClick={() => toast.info(`Viewing resume: ${form.resumeUrl}`)}
                    >
                      View Resume
                    </Button>
                    <Button
                      size="sm"
                      variant="default"
                      className="flex-1 text-xs"
                      disabled={resumeMutation.isPending}
                      onClick={handleResumeSimulatedUpload}
                    >
                      Replace Resume
                    </Button>
                  </div>
                </div>
              ) : (
                <div className="rounded-xl border border-dashed border-border p-6 text-center">
                  <FileText className="mx-auto size-8 text-muted-foreground/60 mb-2" />
                  <p className="text-sm font-medium text-foreground">No resume uploaded</p>
                  <p className="text-xs text-muted-foreground mt-1 mb-4">
                    Upload your resume to enable Mentor Resume Review.
                  </p>
                  <Button
                    size="sm"
                    className="w-full"
                    disabled={resumeMutation.isPending}
                    onClick={handleResumeSimulatedUpload}
                  >
                    <Upload className="mr-1.5 size-4" /> Upload Resume
                  </Button>
                </div>
              )}
            </CardContent>
          </Card>
        </div>
      </div>
    </>
  );
}
