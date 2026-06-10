import Link from "next/link";
import {
  BookText,
  AudioLines,
  SpellCheck,
  Target,
  ArrowRight,
  Lightbulb,
  CheckCircle2,
  ListChecks,
  CalendarDays,
  Sparkles,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { DOMAINS, DOMAIN_MAP, dseLevel, bandLabel, toneClasses, type DomainKey } from "@/lib/dse";
import { fmtDay, fmtRelative, round0 } from "@/lib/format";
import { buttonVariants } from "@/components/ui/button";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { ScoreRing } from "@/components/ui/score-ring";
import { BandTrend } from "@/components/charts/band-trend";
import { MetricTrend } from "@/components/charts/metric-trend";
import { DomainRadar } from "@/components/charts/domain-radar";
import { MetricStat, DeltaChip, BandPill, DomainBar } from "@/components/metrics";
import type { StudentProfile } from "@/lib/queries";

export function StudentDashboard({
  profile,
  classBenchmark,
}: {
  profile: StudentProfile;
  classBenchmark?: Record<DomainKey, number> | null;
}) {
  const latest = profile.latest;
  const bandData = profile.participations.map((p) => ({ label: fmtDay(p.date), band: p.overallBand }));
  const metricData = profile.participations.map((p) => ({
    label: fmtDay(p.date),
    vocabRange: p.vocabRange,
    fluency: p.fluency,
    grammar: p.grammar,
  }));
  const radarData = DOMAINS.map((d) => ({
    domain: DOMAIN_MAP[d.key].short,
    you: profile.domainLatest[d.key],
    benchmark: classBenchmark?.[d.key] ?? 0,
  }));

  if (!latest) {
    return (
      <div className="mx-auto max-w-3xl px-6 py-20 text-center">
        <h1 className="text-2xl font-bold text-slate-900">{profile.name}</h1>
        <p className="mt-2 text-slate-600">No practice sessions yet. Complete one to start building a profile.</p>
        <Link href="/practice" className={cn(buttonVariants(), "mt-6")}>
          Start a practice session <ArrowRight className="h-4 w-4" />
        </Link>
      </div>
    );
  }

  const towardTarget = profile.targetBand ? Math.min(100, (latest.overallBand / profile.targetBand) * 100) : null;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-6 rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <Avatar name={profile.name} seed={profile.avatarSeed} size="xl" />
          <div>
            <div className="flex items-center gap-2">
              <h1 className="text-2xl font-bold tracking-tight text-slate-900">{profile.name}</h1>
              <Badge tone="brand" size="sm">Student</Badge>
            </div>
            <p className="mt-1 text-sm text-slate-500">
              {profile.className} · {profile.sessionsCount} sessions · last active {fmtRelative(latest.date)}
            </p>
            <div className="mt-3 flex flex-wrap items-center gap-2">
              <Badge tone="neutral">
                <CalendarDays className="h-3.5 w-3.5" /> {profile.sessionsCount} weeks tracked
              </Badge>
              {profile.targetBand && (
                <Badge tone="emerald">
                  <Target className="h-3.5 w-3.5" /> Target band {profile.targetBand.toFixed(1)}
                </Badge>
              )}
            </div>
          </div>
        </div>

        <div className="flex items-center gap-5">
          <div className="text-right">
            <p className="text-xs font-medium uppercase tracking-wide text-slate-400">Current band</p>
            <div className="mt-1 flex items-center justify-end gap-2">
              <span className={cn("text-3xl font-bold", toneClasses(latest.overallBand).text)}>
                {latest.overallBand.toFixed(1)}
              </span>
              <DeltaChip value={profile.deltas.overallBand} />
            </div>
            <p className="mt-1 text-xs text-slate-500">
              {bandLabel(latest.overallBand)} · DSE level {dseLevel(latest.overallBand)}
            </p>
            <Link href="/practice" className={cn(buttonVariants({ size: "sm" }), "mt-3")}>
              Practise again <ArrowRight className="h-3.5 w-3.5" />
            </Link>
          </div>
          <ScoreRing value={latest.overallBand} size={92} sublabel="band" />
        </div>
      </div>

      {/* KPI row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <MetricStat
          label="Vocabulary range"
          value={round0(latest.vocabRange)}
          delta={profile.deltas.vocabRange}
          accent="indigo"
          icon={<BookText className="h-4 w-4" />}
          spark={profile.participations.map((p) => p.vocabRange)}
        />
        <MetricStat
          label="Fluency"
          value={round0(latest.fluency)}
          delta={profile.deltas.fluency}
          accent="sky"
          icon={<AudioLines className="h-4 w-4" />}
          spark={profile.participations.map((p) => p.fluency)}
        />
        <MetricStat
          label="Grammar accuracy"
          value={round0(latest.grammar)}
          unit="%"
          delta={profile.deltas.grammar}
          deltaSuffix=""
          accent="emerald"
          icon={<SpellCheck className="h-4 w-4" />}
          spark={profile.participations.map((p) => p.grammar)}
        />
        <MetricStat
          label="Speaking rate"
          value={round0(latest.wordsPerMin)}
          unit=" wpm"
          accent="violet"
          icon={<Sparkles className="h-4 w-4" />}
          spark={profile.participations.map((p) => p.wordsPerMin)}
        />
      </div>

      {/* Main grid */}
      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        <div className="space-y-6 lg:col-span-2">
          <Card>
            <CardHeader className="flex-row items-center justify-between">
              <div>
                <CardTitle>Overall band trajectory</CardTitle>
                <p className="mt-1 text-sm text-slate-500">Mean of the four DSE domains, every session.</p>
              </div>
              {profile.targetBand && towardTarget != null && (
                <div className="text-right">
                  <p className="text-xs text-slate-400">To target</p>
                  <p className="text-sm font-semibold text-emerald-600">{Math.round(towardTarget)}%</p>
                </div>
              )}
            </CardHeader>
            <CardContent>
              <BandTrend data={bandData} target={profile.targetBand} height={230} />
            </CardContent>
          </Card>

          <Card>
            <CardHeader>
              <CardTitle>Tracked metrics over time</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Vocabulary, fluency and grammar across every session.</p>
            </CardHeader>
            <CardContent>
              <MetricTrend data={metricData} height={280} />
            </CardContent>
          </Card>
        </div>

        <div className="space-y-6">
          <Card>
            <CardHeader>
              <CardTitle>Domain profile</CardTitle>
              <p className="mt-1 text-sm text-slate-500">Latest session{classBenchmark ? " vs class average" : ""}.</p>
            </CardHeader>
            <CardContent>
              <DomainRadar data={radarData} showBenchmark={!!classBenchmark} height={250} />
              <div className="mt-4 space-y-4">
                {DOMAINS.map((d) => (
                  <DomainBar key={d.key} domain={d.key} score={profile.domainLatest[d.key]} />
                ))}
              </div>
            </CardContent>
          </Card>
        </div>
      </div>

      {/* Recommendations */}
      <div className="mt-6 grid gap-6 md:grid-cols-3">
        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <CheckCircle2 className="h-4 w-4 text-emerald-500" /> Strengths
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-slate-600">
              {latest.strengths.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-emerald-400" /> {s}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card>
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <Lightbulb className="h-4 w-4 text-amber-500" /> Focus areas
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ul className="space-y-2 text-sm text-slate-600">
              {latest.improvements.map((s, i) => (
                <li key={i} className="flex gap-2">
                  <span className="mt-1.5 h-1.5 w-1.5 shrink-0 rounded-full bg-amber-400" /> {s}
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>

        <Card className="border-brand-200 bg-brand-50/40">
          <CardHeader className="pb-3">
            <CardTitle className="flex items-center gap-2">
              <ListChecks className="h-4 w-4 text-brand-600" /> Recommended next steps
            </CardTitle>
          </CardHeader>
          <CardContent>
            <ol className="space-y-2 text-sm text-slate-700">
              {latest.nextSteps.map((s, i) => (
                <li key={i} className="flex gap-2.5">
                  <span className="grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-600 text-[11px] font-bold text-white">
                    {i + 1}
                  </span>
                  {s}
                </li>
              ))}
            </ol>
          </CardContent>
        </Card>
      </div>

      {/* Session history */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Session history</CardTitle>
          <p className="mt-1 text-sm text-slate-500">Every practice, newest first. Click through for the full report.</p>
        </CardHeader>
        <CardContent className="px-0 sm:px-0">
          <div className="divide-y divide-[var(--border)]">
            {profile.participations
              .slice()
              .reverse()
              .map((p) => (
                <Link
                  key={p.id}
                  href={`/sessions/${p.sessionId}`}
                  className="flex items-center gap-4 px-6 py-3.5 transition-colors hover:bg-slate-50"
                >
                  <div className="w-24 shrink-0 text-sm text-slate-500">{fmtDay(p.date)}</div>
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium text-slate-900">{p.topicTitle}</p>
                    <p className="text-xs text-slate-400">{p.topicCategory}</p>
                  </div>
                  <div className="hidden items-center gap-1.5 md:flex">
                    {DOMAINS.map((d) => {
                      const s = p.domains.find((x) => x.domain === d.key)?.score ?? 0;
                      return (
                        <span
                          key={d.key}
                          className="grid h-7 w-9 place-items-center rounded-md bg-slate-50 text-xs font-semibold text-slate-600"
                          title={DOMAIN_MAP[d.key].label}
                        >
                          {s.toFixed(1)}
                        </span>
                      );
                    })}
                  </div>
                  <BandPill band={p.overallBand} />
                  <ArrowRight className="h-4 w-4 text-slate-300" />
                </Link>
              ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
