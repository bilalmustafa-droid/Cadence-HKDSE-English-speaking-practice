import type { ReactNode } from "react";
import { TrendingUp, TrendingDown, Minus } from "lucide-react";
import { cn } from "@/lib/utils";
import { signed } from "@/lib/format";
import { toneClasses, bandLabel, DOMAIN_MAP, ACCENT_CLASSES, type DomainKey, type Accent } from "@/lib/dse";
import { Card } from "@/components/ui/card";
import { Progress } from "@/components/ui/progress";
import { Sparkline } from "@/components/charts/sparkline";
import { DomainIcon } from "@/components/domain-icon";

export function DeltaChip({ value, suffix = "", digits = 1 }: { value: number; suffix?: string; digits?: number }) {
  const up = value > (digits === 0 ? 0.5 : 0.05);
  const down = value < -(digits === 0 ? 0.5 : 0.05);
  const Icon = up ? TrendingUp : down ? TrendingDown : Minus;
  const tone = up ? "text-emerald-700 bg-emerald-50" : down ? "text-rose-700 bg-rose-50" : "text-slate-500 bg-slate-100";
  return (
    <span className={cn("inline-flex items-center gap-1 rounded-full px-2 py-0.5 text-xs font-semibold", tone)}>
      <Icon className="h-3 w-3" />
      {signed(value, digits)}
      {suffix}
    </span>
  );
}

export function BandPill({ band, showLabel = false, className }: { band: number; showLabel?: boolean; className?: string }) {
  const t = toneClasses(band);
  return (
    <span className={cn("inline-flex items-center gap-1.5 rounded-full px-2.5 py-1 text-sm font-bold", t.bg, t.text, className)}>
      {band.toFixed(1)}
      {showLabel && <span className="text-xs font-medium opacity-80">{bandLabel(band)}</span>}
    </span>
  );
}

export function DomainBar({
  domain,
  score,
  comment,
  showComment = false,
}: {
  domain: DomainKey;
  score: number;
  comment?: string;
  showComment?: boolean;
}) {
  const meta = DOMAIN_MAP[domain];
  const acc = ACCENT_CLASSES[meta.accent];
  return (
    <div>
      <div className="flex items-center justify-between text-sm">
        <span className="inline-flex items-center gap-2 font-medium text-slate-700">
          <span className={cn("grid h-6 w-6 place-items-center rounded-md text-white", acc.solid)}>
            <DomainIcon name={meta.icon} className="h-3.5 w-3.5" />
          </span>
          {meta.short}
        </span>
        <span className="font-semibold text-slate-900">{score.toFixed(1)}</span>
      </div>
      <Progress value={score} max={7} className="mt-2" barClassName={acc.solid} />
      {showComment && comment && <p className="mt-1.5 text-xs leading-relaxed text-slate-500">{comment}</p>}
    </div>
  );
}

export function MetricStat({
  label,
  value,
  unit = "",
  delta,
  deltaSuffix = "",
  accent = "indigo",
  icon,
  spark,
}: {
  label: string;
  value: string | number;
  unit?: string;
  delta?: number;
  deltaSuffix?: string;
  accent?: Accent;
  icon?: ReactNode;
  spark?: number[];
}) {
  const acc = ACCENT_CLASSES[accent];
  return (
    <Card className="p-5">
      <div className="flex items-center justify-between">
        <span className="inline-flex items-center gap-2 text-sm font-medium text-slate-500">
          {icon && <span className={acc.text}>{icon}</span>}
          {label}
        </span>
        {delta !== undefined && <DeltaChip value={delta} suffix={deltaSuffix} />}
      </div>
      <div className="mt-3 flex items-end justify-between gap-2">
        <p className="text-3xl font-bold leading-none text-slate-900">
          {value}
          {unit && <span className="text-base font-medium text-slate-400">{unit}</span>}
        </p>
        {spark && spark.length > 1 && <Sparkline values={spark} color={acc.stroke} />}
      </div>
    </Card>
  );
}
