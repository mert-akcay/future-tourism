"use client";

import {
  Bar,
  BarChart,
  CartesianGrid,
  Legend,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function PlannedVsActualChart({
  data,
}: {
  data: { sprintName: string; planned: number; actual: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={260}>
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
        />
        <Legend wrapperStyle={{ fontSize: 12 }} />
        <Bar
          dataKey="planned"
          name="Planlanan"
          fill="hsl(215 20% 65%)"
          radius={[6, 6, 0, 0]}
        />
        <Bar
          dataKey="actual"
          name="Gerçekleşen"
          fill="hsl(243 75% 59%)"
          radius={[6, 6, 0, 0]}
        />
      </BarChart>
    </ResponsiveContainer>
  );
}
