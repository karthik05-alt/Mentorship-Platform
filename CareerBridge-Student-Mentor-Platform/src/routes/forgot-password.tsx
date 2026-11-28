import { createFileRoute, Link } from "@tanstack/react-router";
import { useState } from "react";
import { ArrowLeft, Loader2, Mail, CheckCircle2 } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { forgotPassword } from "@/services/authService";

export const Route = createFileRoute("/forgot-password")({
  head: () => ({
    meta: [
      { title: "Forgot Password — CareerBridge" },
      { name: "description", content: "Reset your CareerBridge account password securely." },
      { property: "og:title", content: "Forgot Password — CareerBridge" },
      { property: "og:description", content: "Reset your CareerBridge account password securely." },
    ],
  }),
  component: ForgotPasswordPage,
});

export function ForgotPasswordPage() {
  const [email, setEmail] = useState("");
  const [loading, setLoading] = useState(false);
  const [submitted, setSubmitted] = useState(false);
  const [confirmationMessage, setConfirmationMessage] = useState("");
  const [error, setError] = useState<string | null>(null);

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    setError(null);

    const trimmedEmail = email.trim();
    if (!trimmedEmail) {
      setError("Please enter your registered email address.");
      return;
    }

    if (!/^\S+@\S+\.\S+$/.test(trimmedEmail)) {
      setError("Please enter a valid email address.");
      return;
    }

    setLoading(true);
    try {
      const res = await forgotPassword(trimmedEmail);
      setConfirmationMessage(
        res.message ||
          "If an account exists with this email address, you will receive password reset instructions shortly."
      );
      setSubmitted(true);
      toast.success("Password reset request submitted.");
    } catch (err: any) {
      const msg = err.message || "Failed to process password reset request.";
      setError(msg);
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
            Forgot Password
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Enter your email to receive a secure, 15-minute reset link.
          </p>
        </div>

        <Card className="border-slate-200 shadow-sm dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-6 sm:p-8">
            {submitted ? (
              <div className="text-center py-4 space-y-4">
                <div className="mx-auto flex size-14 items-center justify-center rounded-full bg-emerald-100 text-emerald-600 dark:bg-emerald-950/50 dark:text-emerald-400">
                  <CheckCircle2 className="size-8" />
                </div>
                <div>
                  <h2 className="text-lg font-semibold text-slate-900 dark:text-white">
                    Check Your Inbox
                  </h2>
                  <p className="mt-2 text-sm text-slate-600 dark:text-slate-300 leading-relaxed">
                    {confirmationMessage}
                  </p>
                </div>
                <div className="rounded-lg bg-slate-50 dark:bg-slate-800/50 p-3 text-xs text-slate-500 dark:text-slate-400 text-left">
                  <p className="font-medium text-slate-700 dark:text-slate-200 mb-1">Important tips:</p>
                  <ul className="list-disc pl-4 space-y-1">
                    <li>The reset link will expire in <strong>15 minutes</strong>.</li>
                    <li>Check your spam/junk folder if you don't see it in a few minutes.</li>
                    <li>For security, we do not reveal whether the email is registered.</li>
                  </ul>
                </div>
                <div className="pt-2 flex flex-col gap-2">
                  <Button
                    type="button"
                    variant="outline"
                    onClick={() => {
                      setSubmitted(false);
                      setEmail("");
                    }}
                    className="w-full text-xs"
                  >
                    Send another link
                  </Button>
                  <Link
                    to="/student/login"
                    className="text-xs font-semibold text-primary hover:underline text-center mt-2"
                  >
                    Return to Sign In
                  </Link>
                </div>
              </div>
            ) : (
              <form className="space-y-4" onSubmit={handleSubmit} noValidate>
                <div className="space-y-2">
                  <Label htmlFor="forgot-email">Registered Email Address</Label>
                  <div className="relative">
                    <Input
                      id="forgot-email"
                      type="email"
                      value={email}
                      onChange={(e) => {
                        setEmail(e.target.value);
                        if (error) setError(null);
                      }}
                      className="rounded-lg pl-9"
                      placeholder="e.g. you@example.com"
                      autoComplete="email"
                      disabled={loading}
                      autoFocus
                    />
                    <Mail className="absolute left-3 top-1/2 -translate-y-1/2 size-4 text-slate-400" />
                  </div>
                  {error && <p className="text-xs text-destructive font-medium">{error}</p>}
                </div>

                <Button
                  type="submit"
                  className="w-full rounded-lg bg-[#1e275d] hover:bg-[#12183a] text-white font-semibold mt-2"
                  disabled={loading}
                >
                  {loading ? (
                    <>
                      <Loader2 className="mr-2 size-4 animate-spin" /> Sending Link...
                    </>
                  ) : (
                    "Send Password Reset Link"
                  )}
                </Button>

                <div className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-4 text-center text-xs text-slate-500">
                  <span className="text-slate-500">Remember your password? </span>
                  <Link to="/student/login" className="font-semibold text-primary hover:underline">
                    Sign in here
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

export default ForgotPasswordPage;
