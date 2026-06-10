"use client";
import {
  ResponsiveContainer,
  LineChart,
  Line,
  XAxis,
  YAxis,
  CartesianGrid,
  Tooltip,
  Legend,
} from "recharts";

export interface MetricTrendDatum {
  label: string;
  vocabRange: number;
  fluency: number;
  grammar: number;
}

const SERIES = [
  { key: "vocabRange", name: "Vocabulary range", color: "#4f46e5" },
  { key: "fluency", name: "Fluency", color: "#0284c7" },
  { key: "grammar", name: "Grammar accuracy", color: "#059669" },
];

const tooltipStyle = {
  borderRadius: 12,
  border: "1px solid #e8eaf1",
  boxShadow: "0 8px 24px rgba(15,23,42,0.08)",
  fontSize: 12,
};

export function MetricTrend({ data, height = 280 }: { data: MetricTrendDatum[]; height?: number }) {
  return (
    <ResponsiveContainer width="100%" height={height}>
      <LineChart data={data} margin={{ top: 8, right: 10, left: -14, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="#eef0f6" vertical={false} />
        <XAxis dataKey="label" tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} />
        <YAxis domain={[0, 100]} tick={{ fontSize: 11, fill: "#94a3b8" }} axisLine={false} tickLine={false} width={34} />
        <Tooltip contentStyle={tooltipStyle} />
        <Legend iconType="plainline" wrapperStyle={{ fontSize: 12, paddingTop: 8 }} />
        {SERIES.map((s) => (
          <Line
            key={s.key}
            type="monotone"
            dataKey={s.key}
            name={s.name}
            stroke={s.color}
            strokeWidth={2.5}
            dot={{ r: 2.5, strokeWidth: 0, fill: s.color }}
            activeDot={{ r: 4.5 }}
          />
        ))}
      </LineChart>
    </ResponsiveContainer>
  );
}
