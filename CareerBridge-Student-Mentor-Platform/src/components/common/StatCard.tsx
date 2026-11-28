import type { LucideIcon } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";

export function StatCard({
  label, value, hint, icon: Icon, progress,
}: { label: string; value: string; hint?: string; icon: LucideIcon; progress?: number }) {
  return (
    <Card className="surface-card surface-card-hover">
      <CardContent className="p-5">
        <div className="flex items-start justify-between">
          <div>
            <p className="text-xs font-medium uppercase tracking-wide text-muted-foreground">{label}</p>
            <p className="mt-2 text-2xl font-semibold tracking-tight">{value}</p>
          </div>
          <span className="flex size-9 items-center justify-center rounded-lg bg-accent text-accent-foreground">
            <Icon className="size-4" />
          </span>
        </div>
        {typeof progress === "number" ? <Progress value={progress} className="mt-4 h-1.5" /> : null}
        {hint ? <p className="mt-3 text-xs text-muted-foreground">{hint}</p> : null}
      </CardContent>
    </Card>
  );
}
