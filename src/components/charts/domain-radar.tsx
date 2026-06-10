"use client";
import {
  ResponsiveContainer,
  RadarChart,
  PolarGrid,
  PolarAngleAxis,
  PolarRadiusAxis,
  Radar,
  Legend,
  Tooltip,
} from "recharts";

export interface RadarDatum {
  domain: string;
  you: number;
  benchmark?: number;
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e8eaf1",
  boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
  fontSize: 12,
};

export function DomainRadar({
  data,
  benchmarkLabel = "Class average",
  showBenchmark = true,
  height = 280,
}: {
  data: RadarDatum[];
  benchmarkLabel?: string;
  showBenchmark?: boolean;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <RadarChart data={data} outerRadius="72%">
        <PolarGrid stroke="#e8eaf1" />
        <PolarAngleAxis dataKey="domain" tick={{ fontSize: 11, fill: "#64748b" }} />
        <PolarRadiusAxis domain={[0, 7]} tick={{ fontSize: 9, fill: "#cbd5e1" }} axisLine={false} tickCount={4} />
        {showBenchmark && (
          <Radar name={benchmarkLabel} dataKey="benchmark" stroke="#94a3b8" fill="#94a3b8" fillOpacity={0.12} strokeWidth={1.5} />
        )}
        <Radar name="This student" dataKey="you" stroke="#4f46e5" fill="#6366f1" fillOpacity={0.32} strokeWidth={2} />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Tooltip contentStyle={tooltipStyle} />
      </RadarChart>
    </ResponsiveContainer>
  );
}
