import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { StatCard } from "@/components/common/StatCard";
import { Timer, Zap, AlertTriangle, Loader2 } from "lucide-react";
import { getStudentResponseTime, type ResponseTimeData } from "@/services/studentDashboardService";

export const Route = createFileRoute("/student/response-time")({
  head: () => ({
    meta: [
      { title: "Response Time Tracker — CareerBridge" },
      { name: "description", content: "Communication tracker calculating actual mentor response times from database message history." },
      { property: "og:title", content: "Response Time Tracker — CareerBridge" },
      { property: "og:description", content: "Monitor mentor communication metrics." },
    ],
  }),
  component: ResponseTimePage,
});

function ResponseTimePage() {
  const { user } = useAuth();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const {
    data: responseData,
    isLoading
  } = useQuery<ResponseTimeData>({
    queryKey: ["student-response-time", studentId],
    queryFn: () => getStudentResponseTime(studentId),
    enabled: !!studentId,
  });

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Analyzing message timestamps from database...</span>
      </div>
    );
  }

  const hasData = responseData?.hasData ?? false;

  return (
    <>
      <PageHeader
        title="Response Time Tracker"
        description="Response times are strictly calculated from timestamp differences between your messages and mentor replies."
      />

      {!hasData ? (
        <Card className="surface-card mt-6">
          <CardContent className="py-16 text-center">
            <Timer className="mx-auto size-12 text-muted-foreground/40 mb-3" />
            <h3 className="text-lg font-semibold text-foreground">No response data available yet.</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              Response analytics require message exchanges between you and your assigned mentor. As conversations develop in the Messages tab, mentor response times will appear here.
            </p>
          </CardContent>
        </Card>
      ) : (
        <>
          <div className="grid gap-4 sm:grid-cols-3 mt-6">
            <StatCard
              label="Average Response Time"
              value={`${responseData?.averageHours}h`}
              icon={Timer}
              hint={`Calculated across ${responseData?.totalResponses} response pairs`}
            />
            <StatCard
              label="Fast Replies (<12h)"
              value={`${responseData?.fastPercent}%`}
              icon={Zap}
              progress={responseData?.fastPercent ?? 0}
            />
            <StatCard
              label="Delayed Replies (>48h)"
              value={`${responseData?.delayedPercent}%`}
              icon={AlertTriangle}
              progress={responseData?.delayedPercent ?? 0}
            />
          </div>

          <Card className="surface-card mt-6">
            <CardHeader>
              <CardTitle className="text-base font-semibold">Response Health Overview</CardTitle>
            </CardHeader>
            <CardContent>
              <p className="text-sm text-muted-foreground leading-relaxed">
                Based on verified timestamp logs, your mentor responds on average within <span className="font-semibold text-foreground">{responseData?.averageHours} hours</span>. 
                {" "}{responseData?.fastPercent}% of replies were received in less than 12 hours.
              </p>
            </CardContent>
          </Card>
        </>
      )}
    </>
  );
}
