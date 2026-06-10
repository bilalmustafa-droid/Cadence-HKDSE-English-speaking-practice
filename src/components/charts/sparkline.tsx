"use client";
import { ResponsiveContainer, LineChart, Line, YAxis } from "recharts";

/** Tiny axis-less trend line for dense tables. */
export function Sparkline({
  values,
  color = "#4f46e5",
  height = 32,
  width = 96,
}: {
  values: number[];
  color?: string;
  height?: number;
  width?: number;
}) {
  const data = values.map((v, i) => ({ i, v }));
  return (
    <div style={{ width, height }}>
      <ResponsiveContainer width="100%" height="100%">
        <LineChart data={data} margin={{ top: 4, right: 2, left: 2, bottom: 4 }}>
          <YAxis hide domain={["dataMin", "dataMax"]} />
          <Line type="monotone" dataKey="v" stroke={color} strokeWidth={2} dot={false} isAnimationActive={false} />
        </LineChart>
      </ResponsiveContainer>
    </div>
  );
}
