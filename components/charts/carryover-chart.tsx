"use client";

import {
  CartesianGrid,
  Line,
  LineChart,
  ResponsiveContainer,
  Tooltip,
  XAxis,
  YAxis,
} from "recharts";

export function CarryoverChart({
  data,
}: {
  data: { sprintName: string; carryoverRatePct: number }[];
}) {
  return (
    <ResponsiveContainer width="100%" height={240}>
      <LineChart data={data} margin={{ top: 10, right: 12, left: -16, bottom: 0 }}>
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
          unit="%"
        />
        <Tooltip
          contentStyle={{
            borderRadius: 8,
            border: "1px solid hsl(214 32% 91%)",
            fontSize: 12,
          }}
          formatter={(v: number) => [`%${v}`, "Geçişkenlik"]}
        />
        <Line
          type="monotone"
          dataKey="carryoverRatePct"
          stroke="hsl(38 92% 50%)"
          strokeWidth={2.5}
          dot={{ r: 4, fill: "hsl(38 92% 50%)" }}
          activeDot={{ r: 6 }}
        />
      </LineChart>
    </ResponsiveContainer>
  );
}
