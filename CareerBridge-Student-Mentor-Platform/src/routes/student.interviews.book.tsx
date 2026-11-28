import { createFileRoute, Link } from "@tanstack/react-router";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Button } from "@/components/ui/button";
import { PageHeader } from "@/components/common/PageHeader";
import { ArrowLeft, MessageSquare, ShieldCheck } from "lucide-react";

export const Route = createFileRoute("/student/interviews/book")({
  head: () => ({
    meta: [
      { title: "Mock Interview Policy — CareerBridge" },
      { name: "description", content: "Mock interviews are mentor-initiated to ensure high-quality, targeted guidance." },
    ],
  }),
  component: BookInterviewPolicyPage,
});

function BookInterviewPolicyPage() {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Mock Interview Invitations"
        description="CareerBridge mock interviews are mentor-controlled to guarantee thorough interview preparation."
        action={
          <Button variant="ghost" asChild>
            <Link to="/student/interviews">
              <ArrowLeft className="mr-1.5 size-4" /> Back to Interviews
            </Link>
          </Button>
        }
      />

      <Card className="surface-card max-w-xl mx-auto border shadow-xs">
        <CardHeader className="text-center pb-2">
          <div className="size-12 rounded-full bg-primary/10 text-primary mx-auto flex items-center justify-center mb-2">
            <ShieldCheck className="size-6" />
          </div>
          <CardTitle className="text-lg">Mentor-Controlled Scheduling</CardTitle>
        </CardHeader>
        <CardContent className="space-y-4 text-center text-sm text-muted-foreground p-6 pt-2">
          <p>
            To maintain high assessment rigor and ensure you are paired with customized question sets, mock interviews are scheduled directly by your assigned mentor.
          </p>
          <p>
            When your mentor schedules a mock interview, an invitation will appear in your <strong>Live Mock Interview</strong> dashboard and you will receive an email alert.
          </p>

          <div className="pt-4 flex flex-col sm:flex-row justify-center gap-3">
            <Button asChild>
              <Link to="/student/messages" className="gap-1.5">
                <MessageSquare className="size-4" /> Message Your Mentor
              </Link>
            </Button>
            <Button variant="outline" asChild>
              <Link to="/student/interviews">View Your Invitations</Link>
            </Button>
          </div>
        </CardContent>
      </Card>
    </div>
  );
}

export default BookInterviewPolicyPage;
