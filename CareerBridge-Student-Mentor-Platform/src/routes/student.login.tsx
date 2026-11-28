import { createFileRoute, Link, useNavigate } from "@tanstack/react-router";
import { useState } from "react";
import { GraduationCap, Loader2, Eye, EyeOff, ArrowLeft } from "lucide-react";
import { Button } from "@/components/ui/button";
import { Input } from "@/components/ui/input";
import { Label } from "@/components/ui/label";
import { Card, CardContent } from "@/components/ui/card";
import { toast } from "sonner";
import { login } from "@/services/authService";
import { useAuth } from "@/hooks/useAuth";

export const Route = createFileRoute("/student/login")({
  head: () => ({
    meta: [
      { title: "Student Login — CareerBridge" },
      { name: "description", content: "Sign in with your student account credentials." },
      { property: "og:title", content: "Student Login — CareerBridge" },
      { property: "og:description", content: "Sign in with your student account credentials." },
    ],
  }),
  component: StudentLoginPage,
});

export function StudentLoginPage() {
  const [email, setEmail] = useState("");
  const [password, setPassword] = useState("");
  const [showPassword, setShowPassword] = useState(false);
  const [errors, setErrors] = useState<{ email?: string; password?: string }>({});
  const [loading, setLoading] = useState(false);
  const { signIn } = useAuth();
  const navigate = useNavigate();

  const submit = async (e?: React.FormEvent | React.MouseEvent) => {
    if (e && typeof e.preventDefault === "function") {
      e.preventDefault();
    }
    const next: typeof errors = {};
    if (!/^\S+@\S+\.\S+$/.test(email.trim())) next.email = "Enter a valid email address";
    if (password.length < 6) next.password = "Password must be at least 6 characters";
    setErrors(next);
    if (Object.keys(next).length) return;

    setLoading(true);
    try {
      const user = await login(email, password, "student");
      signIn(user);
      toast.success(`Welcome back, ${user.name}`);
      navigate({ to: "/student" });
    } catch (err: any) {
      toast.error(err.message || "Invalid email or password.");
    } finally {
      setLoading(false);
    }
  };

  return (
    <div className="flex min-h-screen items-center justify-center bg-slate-50 p-4 dark:bg-slate-950 font-sans">
      <div className="w-full max-w-md">
        {/* Back to Home Link */}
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
            Student Workspace
          </h1>
          <p className="mt-1 text-sm text-slate-500 dark:text-slate-400">
            Sign in with your student account credentials.
          </p>
        </div>

        <Card className="border-slate-200 shadow-sm dark:border-slate-800 bg-white dark:bg-slate-900">
          <CardContent className="p-6 sm:p-8">
            <form className="space-y-4" onSubmit={submit} noValidate>
              <div className="space-y-2">
                <Label htmlFor="student-email">Email</Label>
                <Input
                  id="student-email"
                  type="email"
                  value={email}
                  onChange={(e) => setEmail(e.target.value)}
                  className="rounded-lg"
                  placeholder="student@example.com"
                  autoComplete="email"
                  disabled={loading}
                />
                {errors.email && <p className="text-xs text-destructive">{errors.email}</p>}
              </div>

              <div className="space-y-2">
                <div className="flex items-center justify-between">
                  <Label htmlFor="student-password">Password</Label>
                  <Link
                    to="/forgot-password"
                    className="text-xs font-medium text-primary hover:underline"
                  >
                    Forgot password?
                  </Link>
                </div>
                <div className="relative">
                  <Input
                    id="student-password"
                    type={showPassword ? "text" : "password"}
                    value={password}
                    onChange={(e) => setPassword(e.target.value)}
                    className="rounded-lg pr-10"
                    placeholder="Enter your password"
                    autoComplete="current-password"
                    disabled={loading}
                  />
                  <button
                    type="button"
                    onClick={() => setShowPassword(!showPassword)}
                    className="absolute inset-y-0 right-0 flex items-center pr-3 text-slate-400 hover:text-slate-600 dark:hover:text-slate-300"
                    tabIndex={-1}
                  >
                    {showPassword ? <EyeOff className="size-4" /> : <Eye className="size-4" />}
                  </button>
                </div>
                {errors.password && <p className="text-xs text-destructive">{errors.password}</p>}
              </div>

              <Button
                type="button"
                onClick={submit}
                className="w-full rounded-lg bg-[#3a93d3] hover:bg-[#2b7cb7] text-white font-semibold mt-2"
                disabled={loading}
              >
                {loading ? (
                  <>
                    <Loader2 className="mr-2 size-4 animate-spin" /> Signing in...
                  </>
                ) : (
                  "Sign In as Student"
                )}
              </Button>
            </form>

            <div className="mt-6 border-t border-slate-200 dark:border-slate-800 pt-4 text-center text-xs text-slate-500">
              <p>
                Don't have a student account?{" "}
                <Link to="/register" state={{ role: "student" }} className="font-semibold text-primary hover:underline">
                  Apply for Mentorship
                </Link>
              </p>
            </div>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

export default StudentLoginPage;
