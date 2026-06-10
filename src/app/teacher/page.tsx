import Link from "next/link";
import { notFound } from "next/navigation";
import {
  GraduationCap,
  Users,
  TrendingUp,
  AlertTriangle,
  ArrowRight,
  CalendarDays,
} from "lucide-react";
import { getClassOverview, type ClassStudentRow } from "@/lib/queries";
import { DOMAINS, DOMAIN_MAP, toneClasses } from "@/lib/dse";
import { cn } from "@/lib/utils";
import { fmtDate, fmtRelative } from "@/lib/format";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { BandPill, DeltaChip, DomainBar } from "@/components/metrics";
import { Sparkline } from "@/components/charts/sparkline";
import { buttonVariants } from "@/components/ui/button";

export const dynamic = "force-dynamic";

const FLAG: Record<NonNullable<ClassStudentRow["flag"]>, { tone: NonNullable<BadgeProps["tone"]>; label: string; color: string }> = {
  "on-track": { tone: "emerald", label: "On track", color: "#059669" },
  watch: { tone: "amber", label: "Watch", color: "#d97706" },
  "at-risk": { tone: "rose", label: "At risk", color: "#e11d48" },
};

export default async function TeacherPage() {
  const klass = await getClassOverview();
  if (!klass) notFound();

  const attention = klass.students.filter((s) => s.flag === "at-risk" || s.flag === "watch");
  const onTrack = klass.students.filter((s) => s.flag === "on-track").length;

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      {/* Header */}
      <div className="flex flex-col gap-5 rounded-2xl border border-[var(--border)] bg-white p-6 shadow-sm sm:flex-row sm:items-center sm:justify-between">
        <div className="flex items-center gap-4">
          <span className="grid h-14 w-14 place-items-center rounded-2xl bg-gradient-to-br from-brand-500 to-violet-600 text-white shadow-sm">
            <GraduationCap className="h-7 w-7" />
          </span>
          <div>
            <h1 className="text-2xl font-bold tracking-tight text-slate-900">{klass.className}</h1>
            <p className="mt-1 text-sm text-slate-500">
              {klass.schoolName} · {klass.teacherName} · {klass.year}
            </p>
          </div>
        </div>
        <Link href="/practice" className={cn(buttonVariants())}>
          Start a class session <ArrowRight className="h-4 w-4" />
        </Link>
      </div>

      {/* KPI row */}
      <div className="mt-6 grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <Card className="p-5">
          <p className="text-sm font-medium text-slate-500">Class average band</p>
          <p className={cn("mt-2 text-3xl font-bold", toneClasses(klass.classAvgBand).text)}>
            {klass.classAvgBand.toFixed(1)}
          </p>
        </Card>
        <Card className="p-5">
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500">
            <Users className="h-4 w-4" /> Students
          </p>
          <p className="mt-2 text-3xl font-bold text-slate-900">{klass.studentCount}</p>
        </Card>
        <Card className="p-5">
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500">
            <TrendingUp className="h-4 w-4 text-emerald-500" /> On track
          </p>
          <p className="mt-2 text-3xl font-bold text-emerald-600">{onTrack}</p>
        </Card>
        <Card className={cn("p-5", attention.length > 0 && "border-amber-200 bg-amber-50/40")}>
          <p className="inline-flex items-center gap-1.5 text-sm font-medium text-slate-500">
            <AlertTriangle className="h-4 w-4 text-amber-500" /> Need attention
          </p>
          <p className="mt-2 text-3xl font-bold text-amber-600">{attention.length}</p>
        </Card>
      </div>

      <div className="mt-6 grid gap-6 lg:grid-cols-3">
        {/* Needs attention */}
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <AlertTriangle className="h-4 w-4 text-amber-500" /> Needs attention
            </CardTitle>
            <p className="mt-1 text-sm text-slate-500">Students who are plateauing, declining, or below band 3.5.</p>
          </CardHeader>
          <CardContent>
            {attention.length === 0 ? (
              <p className="text-sm text-slate-500">Everyone is on track. 🎉</p>
            ) : (
              <div className="space-y-2">
                {attention.map((s) => {
                  const f = FLAG[s.flag!];
                  return (
                    <Link
                      key={s.id}
                      href={`/students/${s.id}`}
                      className="flex items-center gap-3 rounded-xl border border-[var(--border)] p-3 transition-colors hover:bg-slate-50"
                    >
                      <Avatar name={s.name} seed={s.avatarSeed} size="sm" />
                      <div className="min-w-0 flex-1">
                        <p className="text-sm font-medium text-slate-900">{s.name}</p>
                        <p className="text-xs text-slate-400">
                          {s.flag === "at-risk" ? "Declining or below target" : "Slow improvement"} · last active{" "}
                          {s.lastActive ? fmtRelative(s.lastActive) : "—"}
                        </p>
                      </div>
                      <Badge tone={f.tone} size="sm">{f.label}</Badge>
                      {s.latestBand != null && <BandPill band={s.latestBand} />}
                      <DeltaChip value={s.delta} />
                    </Link>
                  );
                })}
              </div>
            )}
          </CardContent>
        </Card>

        {/* Class domain averages */}
        <Card>
          <CardHeader>
            <CardTitle>Class domain averages</CardTitle>
            <p className="mt-1 text-sm text-slate-500">Where the class is strong and weak.</p>
          </CardHeader>
          <CardContent className="space-y-4">
            {DOMAINS.map((d) => (
              <DomainBar key={d.key} domain={d.key} score={klass.classDomainAvg[d.key]} />
            ))}
          </CardContent>
        </Card>
      </div>

      {/* Roster */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Class roster</CardTitle>
          <p className="mt-1 text-sm text-slate-500">Ranked by current band. Click a student for their full profile.</p>
        </CardHeader>
        <CardContent className="px-0">
          {/* header row */}
          <div className="hidden grid-cols-[1.6fr_0.7fr_1fr_1.4fr_0.8fr] gap-3 px-6 pb-2 text-[11px] font-semibold uppercase tracking-wide text-slate-400 md:grid">
            <span>Student</span>
            <span>Sessions</span>
            <span>Trend</span>
            <span>Domains (P · C · V · I)</span>
            <span className="text-right">Band</span>
          </div>
          <div className="divide-y divide-[var(--border)]">
            {klass.students.map((s) => {
              const f = s.flag ? FLAG[s.flag] : null;
              return (
                <Link
                  key={s.id}
                  href={`/students/${s.id}`}
                  className="grid grid-cols-2 items-center gap-3 px-6 py-3 transition-colors hover:bg-slate-50 md:grid-cols-[1.6fr_0.7fr_1fr_1.4fr_0.8fr]"
                >
                  <div className="flex items-center gap-3">
                    <Avatar name={s.name} seed={s.avatarSeed} size="sm" />
                    <div className="min-w-0">
                      <p className="truncate text-sm font-medium text-slate-900">{s.name}</p>
                      {f && <Badge tone={f.tone} size="sm" className="mt-0.5">{f.label}</Badge>}
                    </div>
                  </div>
                  <span className="hidden text-sm text-slate-500 md:block">{s.sessionsCount}</span>
                  <div className="hidden md:block">
                    <Sparkline values={s.bandSeries} color={f?.color ?? "#4f46e5"} />
                  </div>
                  <div className="hidden items-center gap-1.5 md:flex">
                    {DOMAINS.map((d) => (
                      <span
                        key={d.key}
                        className="grid h-7 w-9 place-items-center rounded-md bg-slate-50 text-xs font-semibold text-slate-600"
                        title={DOMAIN_MAP[d.key].label}
                      >
                        {s.domainLatest[d.key].toFixed(1)}
                      </span>
                    ))}
                  </div>
                  <div className="flex items-center justify-end gap-2">
                    <DeltaChip value={s.delta} />
                    {s.latestBand != null && <BandPill band={s.latestBand} />}
                  </div>
                </Link>
              );
            })}
          </div>
        </CardContent>
      </Card>

      {/* Recent sessions */}
      <Card className="mt-6">
        <CardHeader>
          <CardTitle>Recent class sessions</CardTitle>
        </CardHeader>
        <CardContent className="px-0">
          <div className="divide-y divide-[var(--border)]">
            {klass.recentSessions.map((s) => (
              <Link
                key={s.id}
                href={`/sessions/${s.id}`}
                className="flex items-center gap-4 px-6 py-3 transition-colors hover:bg-slate-50"
              >
                <span className="inline-flex w-24 items-center gap-1.5 text-sm text-slate-500">
                  <CalendarDays className="h-3.5 w-3.5" /> {fmtDate(s.date, { day: "numeric", month: "short" })}
                </span>
                <span className="min-w-0 flex-1 truncate text-sm font-medium text-slate-900">{s.topicTitle}</span>
                <div className="flex -space-x-2">
                  {s.participants.slice(0, 4).map((p) => (
                    <Avatar key={p.id} name={p.name} seed={p.avatarSeed} size="xs" ring />
                  ))}
                </div>
                {s.avgBand != null && <BandPill band={s.avgBand} />}
                <ArrowRight className="h-4 w-4 text-slate-300" />
              </Link>
            ))}
          </div>
        </CardContent>
      </Card>
    </div>
  );
}
