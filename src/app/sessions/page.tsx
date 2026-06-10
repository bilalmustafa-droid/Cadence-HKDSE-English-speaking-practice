import Link from "next/link";
import { ArrowRight, Users, CalendarDays } from "lucide-react";
import { listSessions } from "@/lib/queries";
import { Card } from "@/components/ui/card";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { BandPill } from "@/components/metrics";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const DIFF_TONE: Record<string, NonNullable<BadgeProps["tone"]>> = {
  easy: "emerald",
  medium: "amber",
  hard: "rose",
};

export default async function SessionsPage() {
  const sessions = await listSessions(50);

  return (
    <div className="mx-auto max-w-5xl px-4 py-8 sm:px-6">
      <div className="flex items-end justify-between">
        <div>
          <h1 className="text-2xl font-bold tracking-tight text-slate-900">Sessions</h1>
          <p className="mt-1 text-sm text-slate-500">{sessions.length} practice sessions · newest first</p>
        </div>
        <Link href="/practice" className={cn(buttonVariants())}>
          Start practice <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      <div className="mt-6 space-y-3">
        {sessions.map((s) => (
          <Link key={s.id} href={`/sessions/${s.id}`}>
            <Card className="flex flex-col gap-4 p-4 transition-all hover:border-brand-200 hover:shadow-md sm:flex-row sm:items-center">
              <div className="min-w-0 flex-1">
                <div className="flex flex-wrap items-center gap-2">
                  <h3 className="truncate font-semibold text-slate-900">{s.topicTitle}</h3>
                  <Badge tone="neutral" size="sm">{s.topicCategory}</Badge>
                  <Badge tone={DIFF_TONE[s.difficulty]} size="sm" className="capitalize">{s.difficulty}</Badge>
                  {s.status !== "scored" && (
                    <Badge tone="amber" size="sm" className="capitalize">{s.status}</Badge>
                  )}
                </div>
                <p className="mt-1.5 inline-flex items-center gap-3 text-xs text-slate-400">
                  <span className="inline-flex items-center gap-1"><CalendarDays className="h-3.5 w-3.5" /> {fmtDate(s.date)}</span>
                  <span className="inline-flex items-center gap-1"><Users className="h-3.5 w-3.5" /> {s.participantCount} candidates</span>
                </p>
              </div>

              <div className="flex items-center gap-4">
                <div className="flex -space-x-2">
                  {s.participants.slice(0, 4).map((p) => (
                    <Avatar key={p.id} name={p.name} seed={p.avatarSeed} size="sm" ring />
                  ))}
                </div>
                {s.avgBand != null && (
                  <div className="text-right">
                    <p className="text-[10px] font-medium uppercase tracking-wide text-slate-400">avg band</p>
                    <BandPill band={s.avgBand} />
                  </div>
                )}
                <ArrowRight className="h-4 w-4 text-slate-300" />
              </div>
            </Card>
          </Link>
        ))}
      </div>
    </div>
  );
}
