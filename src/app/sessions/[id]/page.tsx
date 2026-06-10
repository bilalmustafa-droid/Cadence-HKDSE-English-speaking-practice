import { notFound } from "next/navigation";
import Link from "next/link";
import { ArrowLeft, CalendarDays, Clock, Users, Layers } from "lucide-react";
import { getSessionReport } from "@/lib/queries";
import { SessionReportView } from "@/components/session-report-view";
import { Badge, type BadgeProps } from "@/components/ui/badge";
import { Card, CardContent } from "@/components/ui/card";
import { fmtDate } from "@/lib/format";

export const dynamic = "force-dynamic";

const DIFF_TONE: Record<string, NonNullable<BadgeProps["tone"]>> = {
  easy: "emerald",
  medium: "amber",
  hard: "rose",
};

function mmss(sec: number) {
  const m = Math.floor(sec / 60);
  const s = Math.round(sec % 60);
  return `${m}:${s.toString().padStart(2, "0")}`;
}

export default async function SessionPage({ params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  const report = await getSessionReport(id);
  if (!report) notFound();

  return (
    <div className="mx-auto max-w-7xl px-4 py-8 sm:px-6">
      <Link href="/sessions" className="inline-flex items-center gap-1.5 text-sm text-slate-500 hover:text-slate-800">
        <ArrowLeft className="h-4 w-4" /> All sessions
      </Link>

      {/* Topic / exam card */}
      <Card className="mt-4 overflow-hidden">
        <div className="bg-gradient-to-br from-brand-600 to-violet-700 px-6 py-5 text-white">
          <div className="flex flex-wrap items-center gap-2 text-xs">
            <span className="rounded-md bg-white/15 px-2 py-0.5 font-mono">{report.topic.code}</span>
            <Badge tone="neutral" size="sm" className="bg-white/15 text-white">{report.topic.category}</Badge>
            <Badge size="sm" className="bg-white/15 text-white capitalize">{report.topic.difficulty}</Badge>
          </div>
          <h1 className="mt-3 text-2xl font-bold tracking-tight">{report.topic.title}</h1>
          <p className="mt-1.5 max-w-3xl text-brand-100">{report.topic.prompt}</p>
        </div>
        <CardContent className="grid gap-6 p-6 md:grid-cols-[1fr_auto]">
          <div>
            <p className="text-xs font-semibold uppercase tracking-wide text-slate-400">Discussion points</p>
            <ul className="mt-3 grid gap-2 sm:grid-cols-2">
              {report.topic.bulletPoints.map((b, i) => (
                <li key={i} className="flex items-start gap-2 text-sm text-slate-700">
                  <span className="mt-0.5 grid h-5 w-5 shrink-0 place-items-center rounded-full bg-brand-50 text-[11px] font-bold text-brand-600">
                    {i + 1}
                  </span>
                  {b}
                </li>
              ))}
            </ul>
          </div>
          <div className="flex flex-wrap items-center gap-4 text-sm text-slate-500 md:flex-col md:items-end md:gap-2">
            <span className="inline-flex items-center gap-1.5"><CalendarDays className="h-4 w-4" /> {fmtDate(report.date)}</span>
            {report.durationSec != null && (
              <span className="inline-flex items-center gap-1.5"><Clock className="h-4 w-4" /> {mmss(report.durationSec)} min</span>
            )}
            <span className="inline-flex items-center gap-1.5"><Users className="h-4 w-4" /> {report.speakers.length} candidates</span>
            <span className="inline-flex items-center gap-1.5 capitalize"><Layers className="h-4 w-4" /> {report.mode} mode</span>
          </div>
        </CardContent>
      </Card>

      <div className="mt-6">
        <SessionReportView report={report} />
      </div>
    </div>
  );
}
