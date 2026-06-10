"use client";
import { useMemo, useState } from "react";
import {
  CheckCircle2,
  AlertTriangle,
  Quote,
  Clock,
  Gauge,
  MessageSquareText,
  Sparkles,
  ArrowRight,
  ScrollText,
} from "lucide-react";
import { cn } from "@/lib/utils";
import { dseLevel, bandLabel, DOMAINS, DOMAIN_MAP, type DomainKey } from "@/lib/dse";
import { Card, CardContent, CardHeader, CardTitle } from "@/components/ui/card";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Progress } from "@/components/ui/progress";
import { ScoreRing } from "@/components/ui/score-ring";
import { DomainBar } from "@/components/metrics";
import { SpeakingPentagon, type PentagonDatum } from "@/components/charts/speaking-pentagon";
import { annotateSpeaker, descriptorFor, MARKING_SCHEME, type SentenceNote } from "@/lib/scoring/rubric";
import type { SessionReport } from "@/lib/queries";

function mmss(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

const DOMAIN_TONE: Record<DomainKey, NonNullable<BadgeProps["tone"]>> = {
  pronunciation: "sky",
  communication: "violet",
  vocabulary: "brand",
  ideas: "emerald",
};

const to7 = (x: number) => Math.max(0, Math.min(7, (x / 100) * 7));

type SpeakerView = SessionReport["speakers"][number];

function buildPentagon(sp: SpeakerView): (PentagonDatum & { bar: string })[] {
  const d = (k: DomainKey) => sp.domains.find((x) => x.domain === k)?.score ?? 0;
  return [
    { short: "Delivery", full: "Pronunciation & Delivery", value: d("pronunciation"), bar: "bg-sky-500" },
    { short: "Interaction", full: "Communication Strategies", value: d("communication"), bar: "bg-violet-500" },
    { short: "Vocabulary", full: "Vocabulary — range & precision", value: to7(sp.vocabRange), bar: "bg-brand-500" },
    { short: "Grammar", full: "Language Patterns — grammar", value: to7(sp.grammar), bar: "bg-emerald-500" },
    { short: "Ideas", full: "Ideas & Organisation", value: d("ideas"), bar: "bg-amber-500" },
  ];
}

export function SessionReportView({ report }: { report: SessionReport }) {
  const [selected, setSelected] = useState(0);
  const sp = report.speakers[selected];
  const pentagon = useMemo(() => (sp ? buildPentagon(sp) : []), [sp]);
  const { well, wrong } = useMemo(() => (sp ? annotateSpeaker(sp) : { well: [], wrong: [] }), [sp]);

  if (!sp) {
    return (
      <Card className="p-10 text-center">
        <p className="text-slate-600">This session has not been scored yet.</p>
      </Card>
    );
  }

  const metrics = [
    { label: "Talk time", value: mmss(sp.talkTimeSec), icon: Clock },
    { label: "Speaking rate", value: `${Math.round(sp.wordsPerMin)} wpm`, icon: Gauge },
    { label: "Fillers", value: `${sp.fillerRate}/100w`, icon: MessageSquareText },
    { label: "Vocabulary", value: Math.round(sp.vocabRange), icon: Sparkles },
    { label: "Fluency", value: Math.round(sp.fluency), icon: Gauge },
    { label: "Grammar", value: `${Math.round(sp.grammar)}%`, icon: CheckCircle2 },
  ];

  return (
    <div className="space-y-6">
      {/* Speaker selector */}
      <div className="flex flex-wrap gap-2">
        {report.speakers.map((s, i) => (
          <button
            key={s.studentId}
            onClick={() => setSelected(i)}
            className={cn(
              "flex items-center gap-2.5 rounded-xl border px-3 py-2 transition-all",
              i === selected
                ? "border-brand-300 bg-brand-50 shadow-sm"
                : "border-[var(--border)] bg-white hover:bg-slate-50",
            )}
          >
            <span
              className="grid h-8 w-8 place-items-center rounded-full text-xs font-semibold text-white"
              style={{ background: `hsl(${(s.name.charCodeAt(0) * 37) % 360} 55% 55%)` }}
            >
              {s.name.split(" ").map((p) => p[0]).slice(0, 2).join("")}
            </span>
            <span className="text-left">
              <span className="block text-sm font-medium leading-tight text-slate-900">{s.name}</span>
              <span className="block text-xs text-slate-400">band {s.overallBand.toFixed(1)}</span>
            </span>
          </button>
        ))}
      </div>

      {/* Score + pentagon */}
      <div className="grid gap-6 lg:grid-cols-3">
        <div className="space-y-6">
          <Card>
            <CardContent className="p-6">
              <div className="flex items-center gap-5">
                <ScoreRing value={sp.overallBand} size={96} sublabel="band" />
                <div>
                  <div className="flex items-center gap-2">
                    <p className="text-lg font-bold text-slate-900">{sp.name}</p>
                    {sp.scorer === "claude" ? (
                      <Badge tone="violet" size="sm">Claude</Badge>
                    ) : (
                      <Badge tone="neutral" size="sm">AI examiner</Badge>
                    )}
                  </div>
                  <p className="text-sm text-slate-500">
                    {bandLabel(sp.overallBand)} · DSE level {dseLevel(sp.overallBand)}
                  </p>
                </div>
              </div>
              <p className="mt-4 text-sm leading-relaxed text-slate-600">{sp.summary}</p>
            </CardContent>
          </Card>

          <Card>
            <CardHeader className="pb-3">
              <CardTitle>Delivery metrics</CardTitle>
            </CardHeader>
            <CardContent className="grid grid-cols-2 gap-3">
              {metrics.map((m) => (
                <div key={m.label} className="rounded-xl border border-[var(--border)] p-3">
                  <span className="inline-flex items-center gap-1.5 text-xs text-slate-500">
                    <m.icon className="h-3.5 w-3.5" /> {m.label}
                  </span>
                  <p className="mt-1 text-lg font-semibold text-slate-900">{m.value}</p>
                </div>
              ))}
            </CardContent>
          </Card>
        </div>

        {/* Speaking capability pentagon */}
        <Card className="lg:col-span-2">
          <CardHeader className="pb-2">
            <CardTitle>Speaking capability</CardTitle>
            <p className="text-sm text-slate-500">
              Five core HKDSE speaking metrics, each scored 0–7.
            </p>
          </CardHeader>
          <CardContent className="grid items-center gap-2 sm:grid-cols-2">
            <SpeakingPentagon data={pentagon} height={300} />
            <ul className="space-y-3.5 sm:pl-2">
              {pentagon.map((p) => (
                <li key={p.short}>
                  <div className="flex items-center justify-between text-sm">
                    <span className="font-medium text-slate-700">{p.full}</span>
                    <span className="font-bold text-slate-900">{p.value.toFixed(1)}</span>
                  </div>
                  <Progress value={p.value} max={7} className="mt-1.5" barClassName={p.bar} />
                </li>
              ))}
            </ul>
          </CardContent>
        </Card>
      </div>

      {/* What went well / wrong */}
      <div className="grid gap-6 lg:grid-cols-2">
        <FeedbackColumn
          kind="well"
          title="What went well"
          subtitle="Sentences that earned credit against the marking scheme."
          notes={well}
        />
        <FeedbackColumn
          kind="wrong"
          title="What went wrong"
          subtitle="Specific sentences holding the band back, with a fix for each."
          notes={wrong}
        />
      </div>

      {/* Marking scheme reference */}
      <Card>
        <CardHeader className="pb-3">
          <CardTitle className="flex items-center gap-2">
            <ScrollText className="h-5 w-5 text-brand-600" /> Assessed against the HKDSE marking scheme
          </CardTitle>
          <p className="mt-1 text-sm text-slate-500">
            Paper 4, Part A · Group Interaction — four official domains, each scored 0–7. The descriptor below is
            the band this candidate currently meets.
          </p>
        </CardHeader>
        <CardContent className="grid gap-5 sm:grid-cols-2">
          {DOMAINS.map((d) => {
            const score = sp.domains.find((x) => x.domain === d.key)?.score ?? 0;
            const band = descriptorFor(d.key, score);
            return (
              <div key={d.key} className="rounded-xl border border-[var(--border)] p-4">
                <DomainBar domain={d.key} score={score} />
                <div className="mt-3 flex items-center gap-2">
                  <Badge tone={DOMAIN_TONE[d.key]} size="sm">{MARKING_SCHEME[d.key].code}</Badge>
                  <span className="text-xs font-semibold text-slate-600">{band.level}</span>
                </div>
                <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{band.descriptor}</p>
                <div className="mt-2.5 flex flex-wrap gap-1">
                  {MARKING_SCHEME[d.key].criteria.map((c) => (
                    <span key={c} className="rounded-md bg-slate-100 px-1.5 py-0.5 text-[10px] font-medium text-slate-500">
                      {c}
                    </span>
                  ))}
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}

function FeedbackColumn({
  kind,
  title,
  subtitle,
  notes,
}: {
  kind: "well" | "wrong";
  title: string;
  subtitle: string;
  notes: SentenceNote[];
}) {
  const well = kind === "well";
  return (
    <Card>
      <CardHeader className="pb-3">
        <CardTitle className="flex items-center gap-2">
          {well ? (
            <CheckCircle2 className="h-5 w-5 text-emerald-500" />
          ) : (
            <AlertTriangle className="h-5 w-5 text-amber-500" />
          )}
          {title}
          <span
            className={cn(
              "ml-1 rounded-full px-2 py-0.5 text-xs font-semibold",
              well ? "bg-emerald-100 text-emerald-700" : "bg-amber-100 text-amber-700",
            )}
          >
            {notes.length}
          </span>
        </CardTitle>
        <p className="mt-1 text-sm text-slate-500">{subtitle}</p>
      </CardHeader>
      <CardContent>
        <ul className="space-y-3">
          {notes.map((n) => (
            <NoteCard key={n.id} note={n} />
          ))}
        </ul>
      </CardContent>
    </Card>
  );
}

function NoteCard({ note }: { note: SentenceNote }) {
  const meta = DOMAIN_MAP[note.domain];
  const well = note.kind === "well";
  return (
    <li className={cn("rounded-xl border p-4", well ? "border-emerald-100 bg-emerald-50/40" : "border-amber-100 bg-amber-50/40")}>
      <div className="flex flex-wrap items-center gap-2">
        <Badge tone={DOMAIN_TONE[note.domain]} size="sm">
          {MARKING_SCHEME[note.domain].code} · {meta.short}
        </Badge>
        <span className="text-xs font-medium text-slate-500">{note.schemePoint}</span>
        <span className="ml-auto inline-flex items-center gap-1 font-mono text-[11px] text-slate-400">
          <Clock className="h-3 w-3" /> {mmss(note.time)}
        </span>
      </div>

      <blockquote
        className={cn(
          "mt-3 rounded-lg border-l-2 bg-white/70 px-3 py-2 text-sm italic leading-relaxed text-slate-700",
          well ? "border-emerald-400" : "border-amber-400",
        )}
      >
        <Quote className={cn("mb-1 h-3.5 w-3.5", well ? "text-emerald-400" : "text-amber-400")} />
        “{note.quote}”
      </blockquote>

      <p className="mt-2.5 text-sm leading-relaxed text-slate-600">{note.explanation}</p>

      {note.fix && (
        <p className="mt-2 flex items-start gap-2 rounded-lg bg-white/80 px-3 py-2 text-sm text-slate-700">
          <ArrowRight className="mt-0.5 h-4 w-4 shrink-0 text-brand-600" />
          <span>
            <span className="font-semibold text-brand-700">Try: </span>
            {note.fix}
          </span>
        </p>
      )}
    </li>
  );
}
