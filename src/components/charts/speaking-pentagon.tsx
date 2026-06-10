"use client";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Tooltip,
} from "recharts";

export interface PentagonDatum {
  /** short axis label shown at the vertex */
  short: string;
  /** full domain label (used by the legend beside the chart) */
  full: string;
  /** 0–7 score */
  value: number;
  /** optional benchmark (e.g. target band) drawn as a faint dashed ring */
  benchmark?: number;
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e8eaf1",
  boxShadow: "0 8px 24px rgba(15,23,42,0.10)",
  fontSize: 12,
};

export function SpeakingPentagon({
  data,
  height = 300,
  showBenchmark = false,
  benchmarkLabel = "Target",
}: {
  data: PentagonDatum[];
  height?: number;
  showBenchmark?: boolean;
  benchmarkLabel?: string;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="70%" margin={{ top: 18, right: 30, bottom: 18, left: 30 }}>
        <defs>
          <linearGradient id="pentaFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.5} />
            <stop offset="100%" stopColor="#7c3aed" stopOpacity={0.18} />
          </linearGradient>
        </defs>
        <PolarGrid gridType="polygon" stroke="#e6e8f0" />
        <PolarAngleAxis dataKey="short" tick={{ fill: "#475569", fontSize: 12, fontWeight: 600 }} />
        <PolarRadiusAxis domain={[0, 7]} tickCount={8} tick={false} axisLine={false} />
        {showBenchmark && (
          <Radar
            name={benchmarkLabel}
            dataKey="benchmark"
            stroke="#94a3b8"
            strokeDasharray="4 4"
            fill="#94a3b8"
            fillOpacity={0.06}
            strokeWidth={1.5}
            isAnimationActive={false}
          />
        )}
        <Radar
          name="This candidate"
          dataKey="value"
          stroke="#4f46e5"
          strokeWidth={2.5}
          fill="url(#pentaFill)"
          dot={{ r: 3.5, fill: "#4f46e5", strokeWidth: 0 }}
          activeDot={{ r: 5 }}
        />
        <Tooltip contentStyle={tooltipStyle} formatter={(v) => [`${Number(v).toFixed(1)} / 7`, "Band"]} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
