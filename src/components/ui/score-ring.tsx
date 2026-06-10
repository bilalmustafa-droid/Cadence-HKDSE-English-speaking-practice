import { cn } from "@/lib/utils";
import { toneClasses, MAX_BAND } from "@/lib/dse";

/** Circular band gauge (0–7 by default), colored by performance tone. */
export function ScoreRing({
  value,
  max = MAX_BAND,
  size = 76,
  stroke = 7,
  sublabel,
  className,
}: {
  value: number;
  max?: number;
  size?: number;
  stroke?: number;
  sublabel?: string;
  className?: string;
}) {
  const pct = Math.max(0, Math.min(1, value / max));
  const radius = (size - stroke) / 2;
  const circ = 2 * Math.PI * radius;
  const dash = circ * pct;
  const color = toneClasses(value).stroke;

  return (
    <div
      className={cn("relative inline-flex items-center justify-center", className)}
      style={{ width: size, height: size }}
    >
      <svg width={size} height={size} className="-rotate-90">
        <circle cx={size / 2} cy={size / 2} r={radius} stroke="#eef0f6" strokeWidth={stroke} fill="none" />
        <circle
          cx={size / 2}
          cy={size / 2}
          r={radius}
          stroke={color}
          strokeWidth={stroke}
          fill="none"
          strokeDasharray={`${dash} ${circ}`}
          strokeLinecap="round"
        />
      </svg>
      <div className="absolute inset-0 flex flex-col items-center justify-center leading-none">
        <span className="font-bold text-slate-900" style={{ fontSize: size * 0.28 }}>
          {value.toFixed(1)}
        </span>
        {sublabel && (
          <span className="mt-0.5 text-[10px] font-medium uppercase tracking-wide text-slate-400">
            {sublabel}
          </span>
        )}
      </div>
    </div>
  );
}
