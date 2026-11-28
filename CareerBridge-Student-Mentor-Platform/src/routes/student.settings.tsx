import { createFileRoute, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { useAuth } from "@/hooks/useAuth";
import { useMutation } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { Label } from "@/components/ui/label";
import { Input } from "@/components/ui/input";
import { Switch } from "@/components/ui/switch";
import { Separator } from "@/components/ui/separator";
import { PageHeader } from "@/components/common/PageHeader";
import { toast } from "sonner";
import { Loader2, LogOut, Lock, Bell, User } from "lucide-react";
import { updateStudentSettings } from "@/services/studentDashboardService";

export const Route = createFileRoute("/student/settings")({
  head: () => ({
    meta: [
      { title: "Settings — CareerBridge" },
      { name: "description", content: "Manage notification preferences, account credentials, and security." },
      { property: "og:title", content: "Settings — CareerBridge" },
      { property: "og:description", content: "Your CareerBridge account settings." },
    ],
  }),
  component: SettingsPage,
});

function SettingsPage() {
  const { user, signOut } = useAuth();
  const navigate = useNavigate();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const [prefs, setPrefs] = useState({
    email: true,
    sessionReminders: true,
    weeklyDigest: false,
    mentorMessages: true
  });

  const [currentPassword, setCurrentPassword] = useState("");
  const [newPassword, setNewPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");

  const passwordMutation = useMutation({
    mutationFn: (pwdData: { currentPassword: string; newPassword: string }) =>
      updateStudentSettings(studentId, pwdData),
    onSuccess: () => {
      toast.success("Password updated successfully");
      setCurrentPassword("");
      setNewPassword("");
      setConfirmPassword("");
    },
    onError: (err: any) => {
      toast.error(err.message || "Failed to update password");
    }
  });

  const handlePasswordChange = (e: React.FormEvent) => {
    e.preventDefault();
    if (!currentPassword) {
      toast.error("Please enter your current password");
      return;
    }
    if (newPassword.length < 6) {
      toast.error("New password must be at least 6 characters long");
      return;
    }
    if (newPassword !== confirmPassword) {
      toast.error("New passwords do not match");
      return;
    }
    passwordMutation.mutate({ currentPassword, newPassword });
  };

  const handleSignOut = () => {
    signOut();
    toast.success("Signed out successfully");
    navigate({ to: "/student-login" });
  };

  return (
    <>
      <PageHeader
        title="Settings"
        description="Manage your account security, notification alerts, and session preferences."
      />

      <div className="grid gap-6 lg:grid-cols-2 mt-6">
        {/* Security & Password Card */}
        <Card className="surface-card">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Lock className="size-4 text-primary" />
              <span>Account & Security</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-4">
            <div>
              <Label className="mb-1.5 block">Logged-in Account Email</Label>
              <Input
                value={user?.email || ""}
                disabled
                className="bg-muted cursor-not-allowed opacity-80"
              />
              <p className="text-[11px] text-muted-foreground mt-1">Verified account credential</p>
            </div>

            <form onSubmit={handlePasswordChange} className="space-y-3 pt-3 border-t border-border">
              <h4 className="text-xs font-semibold uppercase tracking-wider text-muted-foreground">Change Password</h4>
              <div>
                <Label className="mb-1 block text-xs">Current Password</Label>
                <Input
                  type="password"
                  placeholder="Enter current password"
                  value={currentPassword}
                  onChange={(e) => setCurrentPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label className="mb-1 block text-xs">New Password</Label>
                <Input
                  type="password"
                  placeholder="Minimum 6 characters"
                  value={newPassword}
                  onChange={(e) => setNewPassword(e.target.value)}
                  required
                />
              </div>

              <div>
                <Label className="mb-1 block text-xs">Confirm New Password</Label>
                <Input
                  type="password"
                  placeholder="Re-type new password"
                  value={confirmPassword}
                  onChange={(e) => setConfirmPassword(e.target.value)}
                  required
                />
              </div>

              <Button type="submit" size="sm" disabled={passwordMutation.isPending}>
                {passwordMutation.isPending ? <Loader2 className="mr-1.5 size-3.5 animate-spin" /> : null}
                Update Password
              </Button>
            </form>

            <Separator className="my-4" />

            <div className="pt-2">
              <Button
                variant="outline"
                className="w-full text-destructive hover:bg-destructive/10 hover:text-destructive border-destructive/20"
                onClick={handleSignOut}
              >
                <LogOut className="mr-2 size-4" /> Sign out
              </Button>
            </div>
          </CardContent>
        </Card>

        {/* Notification Preferences Card */}
        <Card className="surface-card">
          <CardHeader>
            <CardTitle className="text-base font-semibold flex items-center gap-2">
              <Bell className="size-4 text-primary" />
              <span>Notification Preferences</span>
            </CardTitle>
          </CardHeader>
          <CardContent className="space-y-5">
            {([
              ["email", "Email notifications", "Receive summary emails for mentorship updates"],
              ["sessionReminders", "Session reminders", "Get alerted 1 hour before scheduled sessions"],
              ["mentorMessages", "Mentor message alerts", "Receive alerts when your mentor sends a message"],
              ["weeklyDigest", "Weekly progress digest", "Receive an automated weekly milestone report"],
            ] as const).map(([k, label, desc]) => (
              <div key={k} className="flex items-start justify-between gap-4">
                <div>
                  <Label className="font-medium text-sm block">{label}</Label>
                  <p className="text-xs text-muted-foreground mt-0.5">{desc}</p>
                </div>
                <Switch
                  checked={prefs[k]}
                  onCheckedChange={(v) => {
                    setPrefs((p) => ({ ...p, [k]: v }));
                    toast.success(`${label} ${v ? "enabled" : "disabled"}`);
                  }}
                />
              </div>
            ))}
          </CardContent>
        </Card>
      </div>
    </>
  );
}
