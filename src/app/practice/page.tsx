import { Mic, Users, ArrowRight, ClipboardCheck, Timer } from "lucide-react";
import { getTopics } from "@/lib/queries";
import { startSession } from "@/app/actions";
import { Card } from "@/components/ui/card";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { buttonVariants } from "@/components/ui/button";
import { cn } from "@/lib/utils";

export const dynamic = "force-dynamic";

const DIFF_TONE: Record<string, NonNullable<BadgeProps["tone"]>> = {
  easy: "emerald",
  medium: "amber",
  hard: "rose",
};

export default async function PracticePage() {
  const topics = await getTopics();

  return (
    <div className="mx-auto max-w-6xl px-4 py-10 sm:px-6">
      <div className="text-center">
        <h1 className="text-3xl font-bold tracking-tight text-slate-900">Start a practice session</h1>
        <p className="mx-auto mt-2 max-w-2xl text-slate-600">
          Pick a discussion card to enter a 4-person exam room. You&apos;ll get preparation time, a timed
          group discussion, then per-speaker AI feedback scored to DSE standards.
        </p>
        <div className="mt-5 flex flex-wrap items-center justify-center gap-x-6 gap-y-2 text-sm text-slate-500">
          <span className="inline-flex items-center gap-2"><Users className="h-4 w-4 text-brand-500" /> You + 3 candidates</span>
          <span className="inline-flex items-center gap-2"><Timer className="h-4 w-4 text-brand-500" /> Prep + timed discussion</span>
          <span className="inline-flex items-center gap-2"><ClipboardCheck className="h-4 w-4 text-brand-500" /> Instant scored report</span>
        </div>
      </div>

      <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-3">
        {topics.map((t) => (
          <Card key={t.id} className="flex flex-col p-5">
            <div className="flex items-center gap-2">
              <span className="font-mono text-[11px] text-slate-400">{t.code}</span>
              <Badge tone="neutral" size="sm">{t.category}</Badge>
              <Badge tone={DIFF_TONE[t.difficulty]} size="sm" className="capitalize">{t.difficulty}</Badge>
            </div>
            <h3 className="mt-3 font-semibold text-slate-900">{t.title}</h3>
            <p className="mt-1.5 line-clamp-3 text-sm leading-relaxed text-slate-600">{t.prompt}</p>
            <ul className="mt-3 space-y-1 text-xs text-slate-500">
              {t.bulletPoints.slice(0, 3).map((b, i) => (
                <li key={i} className="flex items-start gap-1.5">
                  <span className="mt-1 h-1 w-1 shrink-0 rounded-full bg-slate-300" /> {b}
                </li>
              ))}
            </ul>
            <form action={startSession} className="mt-5">
              <input type="hidden" name="topicCode" value={t.code} />
              <button type="submit" className={cn(buttonVariants({ size: "sm" }), "w-full")}>
                <Mic className="h-4 w-4" /> Enter exam room <ArrowRight className="h-4 w-4" />
              </button>
            </form>
          </Card>
        ))}
      </div>
    </div>
  );
}
