"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Cell,
  ReferenceLine,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function VelocityChart({
  data,
  average,
}: {
  data: { sprintName: string; points: number }[];
  average: number;
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <BarChart data={data} margin={{ top: 10, right: 8, left: -16, bottom: 0 }}>
        <CartesianGrid strokeDasharray="3 3" stroke="hsl(214 32% 91%)" vertical={false} />
        <XAxis
          dataKey="sprintName"
          tick={{ fontSize: 12, fill: "hsl(215 16% 47%)" }}
          tickLine={false}
          axisLine={false}
        />
        <YAxis
          tick={{ fontSize: 12, fill: "hsl(215 16% 47%)" }}
          tickLine={false}
          axisLine={false}
        />
        <Tooltip
          cursor={{ fill: "hsl(210 40% 96%)" }}
          contentStyle={{
            borderRadius: 8,
            border: "1px solid hsl(214 32% 91%)",
            fontSize: 12,
          }}
          formatter={(v: number) => [`${v} puan`, "Tamamlanan"]}
        />
        <ReferenceLine
          y={average}
          stroke="hsl(243 75% 59%)"
          strokeDasharray="4 4"
          label={{
            value: `Ort. ${average.toFixed(0)}`,
            fontSize: 11,
            fill: "hsl(243 75% 59%)",
            position: "right",
          }}
        />
        <Bar dataKey="points" radius={[6, 6, 0, 0]}>
          {data.map((_, i) => (
            <Cell key={i} fill="hsl(243 75% 59%)" />
          ))}
        </Bar>
      </BarChart>
    </ResponsiveContainer>
  );
}
