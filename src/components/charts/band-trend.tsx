"use client";
import {
  ResponsiveContainer,
  AreaChart,
  Area,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  ReferenceLine,
} from "recharts";

export interface BandTrendDatum {
  label: string;
  band: number;
}

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e8eaf1",
  boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
  fontSize: 12,
};

export function BandTrend({
  data,
  target,
  height = 220,
}: {
  data: BandTrendDatum[];
  target?: number | null;
  height?: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <AreaChart data={data} margin={{ top: 8, right: 10, left: -18, bottom: 0 }}>
        <defs>
          <linearGradient id="bandFill" x1="0" y1="0" x2="0" y2="1">
            <stop offset="0%" stopColor="#6366f1" stopOpacity={0.28} />
            <stop offset="100%" stopColor="#6366f1" stopOpacity={0.02} />
          </linearGradient>
        </defs>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 7]} ticks={[0, 1, 2, 3, 4, 5, 6, 7]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={34} />
        <Tooltip contentStyle={tooltipStyle} formatter={(value) => [Number(value ?? 0).toFixed(1), "Band"]} />
        {target != null && (
          <ReferenceLine
            y={target}
            stroke="#10b981"
            strokeDasharray="5 4"
            label={{ value: `Target ${target.toFixed(1)}`, position: "insideTopRight", fontSize: 10, fill: "#059669" }}
          />
        )}
        <Area type="monotone" dataKey="band" stroke="#4f46e5" strokeWidth={2.5} fill="url(#bandFill)" dot={{ r: 2.5, strokeWidth: 0, fill: "#4f46e5" }} activeDot={{ r: 4.5 }} />
      </AreaChart>
    </ResponsiveContainer>
  );
}
