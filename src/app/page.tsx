import Link from "next/link";
import {
  ArrowRight,
  Users,
  Sparkles,
  LineChart,
  GraduationCap,
  CheckCircle2,
  TrendingUp,
  ClipboardCheck,
} from "lucide-react";
import { BRAND } from "@/lib/brand";
import { DOMAINS, dseLevel, ACCENT_CLASSES } from "@/lib/dse";
import { cn } from "@/lib/utils";
import { buttonVariants } from "@/components/ui/button";
import { Card } from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Avatar } from "@/components/ui/avatar";
import { DomainIcon } from "@/components/domain-icon";
import { BandTrend } from "@/components/charts/band-trend";
import { MetricTrend } from "@/components/charts/metric-trend";
import { getDemoStudentId, getStudentProfile } from "@/lib/queries";
import { fmtDay, signed } from "@/lib/format";

export const dynamic = "force-dynamic";

export default async function Home() {
  const id = await getDemoStudentId();
  const profile = id ? await getStudentProfile(id) : null;
  const bandData = profile?.participations.map((p) => ({ label: fmtDay(p.date), band: p.overallBand })) ?? [];
  const metricData =
    profile?.participations.map((p) => ({
      label: fmtDay(p.date),
      vocabRange: p.vocabRange,
      fluency: p.fluency,
      grammar: p.grammar,
    })) ?? [];

  return (
    <div className="flex flex-col">
      {/* Hero */}
      <section className="relative overflow-hidden border-b border-[var(--border)]">
        <div className="bg-grid pointer-events-none absolute inset-0 opacity-60" />
        <div className="relative mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2 lg:py-24">
          <div>
            <Badge tone="brand" className="mb-5">
              <Sparkles className="h-3.5 w-3.5" /> Built for HKDSE English Paper 4
            </Badge>
            <h1 className="text-4xl font-bold leading-[1.1] tracking-tight text-slate-900 sm:text-5xl">
              Speaking practice that <span className="text-brand-600">remembers</span> every session.
            </h1>
            <p className="mt-5 max-w-xl text-lg leading-relaxed text-slate-600">
              Realistic 4-person exam rooms and an AI examiner that scores to DSE standards — then
              folds every result into one growing profile. {BRAND.differentiator}
            </p>
            <div className="mt-8 flex flex-wrap items-center gap-3">
              <Link href="/practice" className={cn(buttonVariants({ size: "lg" }))}>
                Start a practice session <ArrowRight className="h-4 w-4" />
              </Link>
              <Link href="/dashboard" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
                <LineChart className="h-4 w-4" /> See a student dashboard
              </Link>
            </div>
            <div className="mt-8 flex items-center gap-6 text-sm text-slate-500">
              <span className="inline-flex items-center gap-2">
                <Users className="h-4 w-4 text-brand-500" /> 4-person rooms
              </span>
              <span className="inline-flex items-center gap-2">
                <ClipboardCheck className="h-4 w-4 text-brand-500" /> DSE-aligned scoring
              </span>
              <span className="inline-flex items-center gap-2">
                <TrendingUp className="h-4 w-4 text-brand-500" /> Progress over time
              </span>
            </div>
          </div>

          {/* Live hero card: the focus student's real trajectory */}
          {profile && (
            <Card className="animate-fade-up p-5 shadow-xl shadow-slate-200/60">
              <div className="flex items-center justify-between">
                <div className="flex items-center gap-3">
                  <Avatar name={profile.name} seed={profile.avatarSeed} size="md" />
                  <div>
                    <p className="text-sm font-semibold text-slate-900">{profile.name}</p>
                    <p className="text-xs text-slate-500">{profile.className} · {profile.sessionsCount} sessions</p>
                  </div>
                </div>
                <div className="text-right">
                  <p className="text-2xl font-bold text-slate-900">{profile.latest?.overallBand.toFixed(1)}</p>
                  <p className="text-xs font-medium text-emerald-600">
                    {signed(profile.deltas.overallBand)} bands · DSE {dseLevel(profile.latest?.overallBand ?? 0)}
                  </p>
                </div>
              </div>
              <div className="mt-4 rounded-xl border border-[var(--border)] bg-slate-50/50 p-2">
                <BandTrend data={bandData} target={profile.targetBand} height={180} />
              </div>
              <p className="mt-3 text-center text-xs text-slate-500">
                Overall band trajectory · 12 weeks of practice
              </p>
            </Card>
          )}
        </div>
      </section>

      {/* How it works */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900">How it works</h2>
        <p className="mx-auto mt-2 max-w-2xl text-center text-slate-600">
          The same exam realism students get elsewhere — plus the continuity that turns practice into measurable progress.
        </p>
        <div className="mt-10 grid gap-6 md:grid-cols-3">
          {[
            { n: "1", icon: Users, title: "Join a 4-person room", body: "Enter a live exam room with a real DSE discussion card, prep time, and a timed group discussion." },
            { n: "2", icon: ClipboardCheck, title: "Get examiner feedback", body: "The AI examiner scores all four DSE domains per speaker, with specific feedback and a transcript." },
            { n: "3", icon: TrendingUp, title: "Watch your profile grow", body: "Every session updates your longitudinal profile — vocabulary, fluency and grammar tracked over time." },
          ].map((s) => (
            <Card key={s.n} className="p-6">
              <div className="flex items-center gap-3">
                <span className="grid h-10 w-10 place-items-center rounded-xl bg-brand-50 text-brand-600">
                  <s.icon className="h-5 w-5" />
                </span>
                <span className="text-xs font-bold text-slate-300">STEP {s.n}</span>
              </div>
              <h3 className="mt-4 text-lg font-semibold text-slate-900">{s.title}</h3>
              <p className="mt-2 text-sm leading-relaxed text-slate-600">{s.body}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Adaptive learning path (the differentiator) */}
      <section className="border-y border-[var(--border)] bg-white">
        <div className="mx-auto grid max-w-7xl items-center gap-12 px-6 py-16 lg:grid-cols-2">
          <div>
            <Badge tone="emerald" className="mb-4">
              <TrendingUp className="h-3.5 w-3.5" /> Adaptive learning path
            </Badge>
            <h2 className="text-3xl font-bold tracking-tight text-slate-900">
              One profile that compounds, session after session.
            </h2>
            <p className="mt-4 text-slate-600">
              Most tools treat every practice as a one-off. We track vocabulary range, fluency and
              grammar accuracy across every session, so students and teachers can see real growth —
              and target exactly what to work on next.
            </p>
            <ul className="mt-6 space-y-3">
              {[
                "Longitudinal trends for every metric, not isolated scores",
                "Personalised next-step drills based on the weakest domain",
                "A target band with a clear trajectory towards it",
              ].map((t) => (
                <li key={t} className="flex items-start gap-3 text-sm text-slate-700">
                  <CheckCircle2 className="mt-0.5 h-5 w-5 shrink-0 text-emerald-500" /> {t}
                </li>
              ))}
            </ul>
            <Link href="/dashboard" className={cn(buttonVariants({ variant: "outline" }), "mt-7")}>
              Explore the dashboard <ArrowRight className="h-4 w-4" />
            </Link>
          </div>
          <Card className="p-5">
            <p className="mb-2 text-sm font-semibold text-slate-900">Tracked metrics over 12 weeks</p>
            <MetricTrend data={metricData} height={260} />
          </Card>
        </div>
      </section>

      {/* The four domains */}
      <section className="mx-auto max-w-7xl px-6 py-16">
        <h2 className="text-center text-2xl font-bold tracking-tight text-slate-900">
          Scored on the four official DSE domains
        </h2>
        <div className="mt-10 grid gap-5 sm:grid-cols-2 lg:grid-cols-4">
          {DOMAINS.map((d) => (
            <Card key={d.key} className="p-6">
              <span className={cn("grid h-11 w-11 place-items-center rounded-xl text-white", ACCENT_CLASSES[d.accent].solid)}>
                <DomainIcon name={d.icon} className="h-5 w-5" />
              </span>
              <h3 className="mt-4 font-semibold text-slate-900">{d.label}</h3>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-600">{d.blurb}</p>
            </Card>
          ))}
        </div>
      </section>

      {/* Teacher teaser */}
      <section className="border-t border-[var(--border)] bg-gradient-to-br from-brand-600 to-violet-700">
        <div className="mx-auto flex max-w-7xl flex-col items-center gap-6 px-6 py-14 text-center">
          <span className="grid h-12 w-12 place-items-center rounded-2xl bg-white/15 text-white">
            <GraduationCap className="h-6 w-6" />
          </span>
          <h2 className="max-w-2xl text-3xl font-bold tracking-tight text-white">
            A live class dashboard for teachers — zero marking workload.
          </h2>
          <p className="max-w-2xl text-brand-100">
            See every student&apos;s trajectory at a glance, spot who needs intervention, and drill into
            any student&apos;s full profile. Practice becomes school infrastructure, not a one-off app.
          </p>
          <Link href="/teacher" className={cn(buttonVariants({ variant: "secondary", size: "lg" }))}>
            Open the teacher dashboard <ArrowRight className="h-4 w-4" />
          </Link>
        </div>
      </section>
    </div>
  );
}
