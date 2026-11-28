import { createFileRoute } from "@tanstack/react-router";
import { useAuth } from "@/hooks/useAuth";
import { useQuery } from "@tanstack/react-query";
import { Card, CardContent } from "@/components/ui/card";
import { PageHeader } from "@/components/common/PageHeader";
import { BookOpen, Loader2 } from "lucide-react";
import { getStudentResources } from "@/services/studentDashboardService";

export const Route = createFileRoute("/student/resources")({
  head: () => ({
    meta: [
      { title: "Resources — CareerBridge" },
      { name: "description", content: "Curated learning and mentorship resources." },
      { property: "og:title", content: "Resources — CareerBridge" },
      { property: "og:description", content: "Platform resources for your career journey." },
    ],
  }),
  component: ResourcesPage,
});

function ResourcesPage() {
  const { user } = useAuth();
  const studentId = user?.id ? String(user.id).replace(/[^0-9]/g, "") : "";

  const { data: resources = [], isLoading } = useQuery<any[]>({
    queryKey: ["student-resources", studentId],
    queryFn: () => getStudentResources(studentId),
    enabled: !!studentId,
  });

  if (isLoading) {
    return (
      <div className="flex h-[400px] items-center justify-center">
        <Loader2 className="size-8 animate-spin text-primary" />
        <span className="ml-3 text-sm text-muted-foreground">Checking resource library...</span>
      </div>
    );
  }

  return (
    <>
      <PageHeader
        title="Resources"
        description="Learning material and mentorship resources curated for your career domain."
      />

      {resources.length === 0 ? (
        <Card className="surface-card mt-6">
          <CardContent className="py-16 text-center">
            <BookOpen className="mx-auto size-12 text-muted-foreground/40 mb-3" />
            <h3 className="text-lg font-semibold text-foreground">No resources available yet.</h3>
            <p className="text-sm text-muted-foreground mt-1 max-w-md mx-auto">
              Curated articles, roadmaps, and guides for your career domain will appear here once added to the platform database.
            </p>
          </CardContent>
        </Card>
      ) : (
        <div className="grid gap-4 md:grid-cols-2 xl:grid-cols-3 mt-6">
          {resources.map((r: any) => (
            <Card key={r.id} className="surface-card">
              <CardContent className="p-5">
                <h4 className="font-semibold text-foreground">{r.title}</h4>
                <p className="text-xs text-muted-foreground mt-1">{r.description}</p>
              </CardContent>
            </Card>
          ))}
        </div>
      )}
    </>
  );
}
