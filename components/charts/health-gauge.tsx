"use client";

import {
  PolarAngleAxis,
  RadialBar,
  RadialBarChart,
  ResponsiveContainer,
} from "recharts";

function scoreColor(score: number): string {
  if (score >= 85) return "hsl(142 71% 45%)";
  if (score >= 65) return "hsl(243 75% 59%)";
  if (score >= 45) return "hsl(38 92% 50%)";
  return "hsl(0 72% 51%)";
}

export function HealthGauge({
  score,
  label,
}: {
  score: number;
  label: string;
}) {
  const color = scoreColor(score);
  const data = [{ name: "health", value: score, fill: color }];

  return (
    <div className="relative">
      <ResponsiveContainer width="100%" height={200}>
        <RadialBarChart
          innerRadius="72%"
          outerRadius="100%"
          data={data}
          startAngle={210}
          endAngle={-30}
        >
          <PolarAngleAxis
            type="number"
            domain={[0, 100]}
            angleAxisId={0}
            tick={false}
          />
          <RadialBar
            background={{ fill: "hsl(210 40% 94%)" }}
            dataKey="value"
            cornerRadius={12}
            angleAxisId={0}
          />
        </RadialBarChart>
      </ResponsiveContainer>
      <div className="pointer-events-none absolute inset-0 flex flex-col items-center justify-center">
        <span className="text-4xl font-bold" style={{ color }}>
          {score}
        </span>
        <span className="text-xs text-muted-foreground">/ 100</span>
        <span
          className="mt-1 rounded-full px-2 py-0.5 text-xs font-medium"
          style={{ backgroundColor: `${color}22`, color }}
        >
          {label}
        </span>
      </div>
    </div>
  );
}
