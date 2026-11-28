import { Building2, Clock, Star, Sparkles } from "lucide-react";
import { Card, CardContent } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Avatar, AvatarFallback } from "@/components/ui/avatar";
import { Progress } from "@/components/ui/progress";
import type { Mentor } from "@/data/mockData";
import { initials } from "@/utils/format";

export function MentorCard({ mentor, onWhy, onConnect }: { mentor: Mentor; onWhy: () => void; onConnect: () => void }) {
  return (
    <Card className="surface-card surface-card-hover overflow-hidden">
      <CardContent className="p-5">
        <div className="flex items-start gap-3">
          <Avatar className="size-12">
            <AvatarFallback className="bg-accent text-accent-foreground">{initials(mentor.name)}</AvatarFallback>
          </Avatar>
          <div className="min-w-0 flex-1">
            <p className="truncate font-semibold">{mentor.name}</p>
            <p className="truncate text-sm text-muted-foreground">{mentor.title}</p>
            <p className="mt-1 flex items-center gap-1.5 text-xs text-muted-foreground">
              <Building2 className="size-3.5" /> {mentor.company} · {mentor.location}
            </p>
          </div>
          <div className="text-right">
            <p className="text-xl font-semibold text-primary">{mentor.matchPercentage}%</p>
            <p className="text-[11px] uppercase tracking-wide text-muted-foreground">match</p>
          </div>
        </div>

        <Progress value={mentor.matchPercentage} className="mt-4 h-1.5" />

        <div className="mt-4 grid grid-cols-2 gap-3 text-xs">
          <div>
            <p className="text-muted-foreground">Domain</p>
            <p className="font-medium">{mentor.domain}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Experience</p>
            <p className="font-medium">{mentor.experience} years</p>
          </div>
          <div>
            <p className="text-muted-foreground">Availability</p>
            <p className="font-medium">{mentor.availability}</p>
          </div>
          <div>
            <p className="text-muted-foreground">Rating</p>
            <p className="flex items-center gap-1 font-medium">
              <Star className="size-3.5 fill-warning text-warning" /> {mentor.rating}
            </p>
          </div>
        </div>

        <div className="mt-4 flex flex-wrap gap-1.5">
          {mentor.skills.slice(0, 4).map((s) => (
            <Badge key={s} variant="secondary" className="font-normal">{s}</Badge>
          ))}
          {mentor.skills.length > 4 ? <Badge variant="outline">+{mentor.skills.length - 4}</Badge> : null}
        </div>

        <p className="mt-4 flex items-center gap-1.5 text-xs text-muted-foreground">
          <Clock className="size-3.5" /> Replies in ~{mentor.avgResponseHours}h · {mentor.sessions} sessions
        </p>

        <div className="mt-4 flex gap-2">
          <Button className="flex-1" onClick={onConnect}>Request Mentor</Button>
          <Button variant="outline" onClick={onWhy}>
            <Sparkles className="mr-1.5 size-4" /> Why?
          </Button>
        </div>
      </CardContent>
    </Card>
  );
}
