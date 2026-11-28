import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState, useMemo } from "react";
import {
  ArrowLeft,
  Loader2,
  Eye,
  EyeOff,
  CheckCircle2,
  AlertCircle,
  Lock,
  Check,
  X
} from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { resetPassword } from "@/services/authService";

export const Route = createFileRoute("/reset-password")({
  head: () => ({
    meta: [
      { title: "Set New Password — CareerBridge" },
      { name: "description", content: "Create a new secure password for your CareerBridge account." },
      { property: "og:title", content: "Set New Password — CareerBridge" },
      { property: "og:description", content: "Create a new secure password for your CareerBridge account." },
    ],
  }),
  component: ResetPasswordPage,
});

export function ResetPasswordPage() {
  const navigate = useNavigate();

  // Extract token from URL search query parameter (e.g. /reset-password?token=...)
  const token = useMemo(() => {
    if (typeof window === "undefined") return "";
    const params = new URLSearchParams(window.location.search);
    return params.get("token") || "";
  }, []);

  const [password, setPassword] = useState("");
  const [confirmPassword, setConfirmPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [showConfirmPassword, setShowConfirmPassword] = useState(false);
  const [loading, setLoading] = useState(false);
  const [success, setSuccess] = useState(false);
  const [errorMessage, setErrorMessage] = useState<string | null>(null);

  // Password requirements calculation
  const validations = useMemo(() => {
    return {
      minLength: password.length >= 6,
      matchesConfirm: password.length > 0 && password === confirmPassword,
    };
  }, [password, confirmPassword]);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setErrorMessage(null);

    if (!token) {
      setErrorMessage("No password reset token was found in the link. Please request a new reset link.");
      return;
    }

    if (password.length < 6) {
      setErrorMessage("Password must be at least 6 characters long.");
      return;
    }

    if (password !== confirmPassword) {
      setErrorMessage("Passwords do not match.");
      return;
    }

    setLoading(true);
    try {
      await resetPassword(token, password);
      setSuccess(true);
      toast.success("Password reset successfully! You can now sign in.");
    } catch (err: any) {
      const msg = err.message || "Failed to reset password. The link may have expired or already been used.";
      setErrorMessage(msg);
      toast.error(msg);
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950 font-sans">
      <div className="w-full max-w-md">
        {/* Back Link */}
        <Link
          to="/"
          className="mb-6 inline-flex items-center gap-1.5 text-xs font-semibold text-slate-500 hover:text-slate-900 dark:hover:text-white transition-colors"
        >
          <ArrowLeft className="size-3.5" /> Back to CareerBridge Home
        </Link>

        {/* Brand Header */}
        <div className="mb-6 flex flex-col items-center justify-center text-center">
          <Link to="/" className="mb-3 flex items-center gap-2">
            <img src="/logo.png" alt="CareerBridge Logo" className="h-16 w-auto object-contain" />
          </Link>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900 dark:text-white">
            Set New Password
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Choose a strong, secure password for your account.
          </p>
        </div>

        <Card className="border-slate-200 shadow-sm dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-6 sm:p-8">
            {success ? (
              <div className="text-center py-4 space-y-4">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <CheckCircle2 className="size-8" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    Password Reset Complete
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    Your password has been securely updated in CareerBridge. You can now log in with your new credentials.
                  </p>
                </div>
                <div className="pt-2">
                  <Button
                    type="button"
                    onClick={() => navigate({ to: "/student/login" })}
                    className="w-full rounded-lg bg-[#1e275d] hover:bg-[#12183a] text-white font-semibold"
                  >
                    Go to Sign In
                  </Button>
                </div>
              </div>
            ) : !token ? (
              <div className="text-center py-4 space-y-4">
                <div className="mx-auto flex size-12 items-center justify-center rounded-full bg-rose-100 text-rose-600 dark:bg-rose-950/50 dark:text-rose-400">
                  <AlertCircle className="size-6" />
                </div>
                <div>
                  <h2 className="text-base font-semibold text-slate-900 dark:text-white">
                    Missing or Invalid Reset Link
                  </h2>
                  <p className="mt-2 text-xs text-slate-600 dark:text-slate-400 leading-relaxed">
                    This password reset link is invalid or incomplete because it does not contain a security token.
                  </p>
                </div>
                <div className="pt-2">
                  <Link to="/forgot-password">
                    <Button type="button" className="w-full text-xs">
                      Request a New Reset Link
                    </Button>
                  </Link>
                </div>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                {errorMessage && (
                  <div className="flex items-start gap-2.5 rounded-lg border border-destructive/20 bg-destructive/10 p-3 text-xs text-destructive">
                    <AlertCircle className="size-4 shrink-0 mt-0.5" />
                    <div className="leading-snug">
                      <p className="font-semibold">{errorMessage}</p>
                      <p className="mt-1">
                        If the link expired, please{" "}
                        <Link to="/forgot-password" className="underline font-bold">
                          request a new reset link
                        </Link>.
                      </p>
                    </div>
                  </div>
                )}

                <div className="space-y-2">
                  <Label htmlFor="new-password">New Password</Label>
                  <div className="relative">
                    <Input
                      id="new-password"
                      type={showPassword ? "text" : "password"}
                      value={password}
                      onChange={(e) => {
                        setPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="rounded-lg pr-10 pl-9"
                      placeholder="At least 6 characters"
                      autoComplete="new-password"
                      disabled={loading}
                      autoFocus
                    />
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <button
                      type="button"
                      onClick={() => setShowPassword(!showPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                      tabIndex={-1}
                    >
                      {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                <div className="space-y-2">
                  <Label htmlFor="confirm-password">Confirm New Password</Label>
                  <div className="relative">
                    <Input
                      id="confirm-password"
                      type={showConfirmPassword ? "text" : "password"}
                      value={confirmPassword}
                      onChange={(e) => {
                        setConfirmPassword(e.target.value);
                        if (errorMessage) setErrorMessage(null);
                      }}
                      className="rounded-lg pr-10 pl-9"
                      placeholder="Confirm your password"
                      autoComplete="new-password"
                      disabled={loading}
                    />
                    <Lock className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                    <button
                      type="button"
                      onClick={() => setShowConfirmPassword(!showConfirmPassword)}
                      className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                      tabIndex={-1}
                    >
                      {showConfirmPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                    </button>
                  </div>
                </div>

                {/* Password checklist */}
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/40 p-3 space-y-1.5 text-xs text-slate-600 dark:text-slate-300">
                  <div className="flex items-center gap-1.5">
                    {validations.minLength ? (
                      <Check className="size-3.5 text-emerald-600 font-bold" />
                    ) : (
                      <X className="size-3.5 text-slate-400" />
                    )}
                    <span className={validations.minLength ? "text-emerald-700 dark:text-emerald-400 font-medium" : ""}>
                      At least 6 characters
                    </span>
                  </div>
                  <div className="flex items-center gap-1.5">
                    {validations.matchesConfirm ? (
                      <Check className="size-3.5 text-emerald-600 font-bold" />
                    ) : (
                      <X className="size-3.5 text-slate-400" />
                    )}
                    <span className={validations.matchesConfirm ? "text-emerald-700 dark:text-emerald-400 font-medium" : ""}>
                      Passwords match
                    </span>
                  </div>
                </div>

                <Button
                  type="submit"
                  className="w-full rounded-lg bg-[#1e275d] hover:bg-[#12183a] text-white font-semibold mt-2"
                  disabled={loading || !validations.minLength || !validations.matchesConfirm}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" /> Updating Password...
                    </>
                  ) : (
                    "Reset Password"
                  )}
                </Button>

                <div className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-4 text-center text-xs text-slate-500">
                  <Link to="/student/login" className="font-semibold text-primary hover:underline">
                    Back to Sign In
                  </Link>
                </div>
              </form>
            )}
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default ResetPasswordPage;
