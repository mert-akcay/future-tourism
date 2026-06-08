"use client";

import * as React from "react";
import {
  ClipboardCheck,
  Sparkles,
  TrendingUp,
  TrendingDown,
  Repeat,
  HeartPulse,
  CheckCircle2,
  ArrowRightLeft,
} from "lucide-react";
import type {
  DeviationMetric,
  Sprint,
  SprintHealth,
  SprintReview,
} from "@/lib/types";
import type { CarryoverMetric } from "@/lib/ai/carryover";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/stat-card";
import { CopyButton } from "@/components/copy-button";
import { HealthGauge } from "@/components/charts/health-gauge";
import { PlannedVsActualChart } from "@/components/charts/planned-vs-actual-chart";
import { CarryoverChart } from "@/components/charts/carryover-chart";
import { RoleGate } from "@/components/role-gate";
import { cn } from "@/lib/utils";

interface Props {
  sprints: Sprint[];
  reviews: SprintReview[];
  deviations: DeviationMetric[];
  carryovers: CarryoverMetric[];
  healths: SprintHealth[];
}

export function SprintReviewClient({
  sprints,
  reviews,
  deviations,
  carryovers,
  healths,
}: Props) {
  // Varsayılan: en son tamamlanan sprint (yoksa ilk)
  const defaultSprint =
    [...sprints].reverse().find((s) => s.status === "completed") ?? sprints[0];
  const [selectedId, setSelectedId] = React.useState(defaultSprint.id);

  const review = reviews.find((r) => r.sprintId === selectedId)!;
  const deviation = deviations.find((d) => d.sprintId === selectedId)!;
  const carryover = carryovers.find((c) => c.sprintId === selectedId)!;
  const health = healths.find((h) => h.sprintId === selectedId)!;

  const chartData = deviations.map((d) => ({
    sprintName: d.sprintName,
    planned: d.plannedPoints,
    actual: d.completedPoints,
  }));
  const carryoverData = carryovers.map((c) => ({
    sprintName: c.sprintName,
    carryoverRatePct: c.carryoverRatePct,
  }));

  const reviewText = buildReviewText(review, deviation, carryover, health);
  const deviationPositive = deviation.pointDeviationPct >= 0;

  return (
    <div className="space-y-6">
      {/* Sprint seçici */}
      <div className="flex flex-wrap items-center gap-2">
        <span className="text-sm text-muted-foreground">Sprint:</span>
        {sprints.map((s) => (
          <button
            key={s.id}
            onClick={() => setSelectedId(s.id)}
            className={cn(
              "rounded-lg border px-3 py-1.5 text-sm transition-colors",
              selectedId === s.id
                ? "border-primary bg-accent font-medium text-accent-foreground"
                : "border-border hover:bg-secondary/60"
            )}
          >
            {s.name}
            {s.status === "active" && (
              <Badge variant="success" className="ml-2">
                Aktif
              </Badge>
            )}
          </button>
        ))}
      </div>

      {/* KPI kartları */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
        <StatCard
          label="Tamamlanma"
          value={`%${review.completionRatePct}`}
          sub={`${review.completedCount} görev tamamlandı`}
          icon={CheckCircle2}
          accent="success"
        />
        <StatCard
          label="Puan Sapması"
          value={`${deviationPositive ? "+" : ""}${deviation.pointDeviationPct}%`}
          sub={`${deviation.completedPoints}/${deviation.plannedPoints} SP`}
          icon={deviationPositive ? TrendingUp : TrendingDown}
          accent={deviationPositive ? "success" : "warning"}
        />
        <StatCard
          label="Geçişkenlik"
          value={`%${carryover.carryoverRatePct}`}
          sub={`${carryover.carriedOverCount} görev devredildi`}
          icon={Repeat}
          accent={carryover.carryoverRatePct > 20 ? "warning" : "primary"}
        />
        <StatCard
          label="Sprint Sağlığı"
          value={health.score}
          sub={health.label}
          icon={HeartPulse}
          accent={
            health.score >= 85
              ? "success"
              : health.score >= 45
              ? "primary"
              : "destructive"
          }
        />
      </div>

      {/* AI Review özeti */}
      <Card>
        <CardHeader className="flex-row items-start justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <ClipboardCheck className="h-4 w-4 text-primary" /> AI Sprint
              Review — Bu Sprint Ne Başardık?
            </CardTitle>
            <CardDescription>
              Otomatik üretilen demo raporu ve özet metni
            </CardDescription>
          </div>
          <CopyButton text={reviewText} label="Demo Raporunu Kopyala" />
        </CardHeader>
        <CardContent className="space-y-4">
          <div className="rounded-lg bg-accent/60 p-4">
            <p className="flex items-start gap-2 font-medium text-accent-foreground">
              <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
              {review.headline}
            </p>
            <p className="mt-2 text-sm leading-relaxed text-foreground">
              {review.summary}
            </p>
          </div>
          {review.highlights.length > 0 && (
            <div>
              <p className="mb-2 text-sm font-medium">Öne çıkan teslimler</p>
              <ul className="grid gap-2 sm:grid-cols-2">
                {review.highlights.map((h) => (
                  <li
                    key={h}
                    className="flex items-start gap-2 rounded-lg border border-border p-2.5 text-sm"
                  >
                    <CheckCircle2 className="mt-0.5 h-4 w-4 shrink-0 text-success" />
                    {h}
                  </li>
                ))}
              </ul>
            </div>
          )}
        </CardContent>
      </Card>

      {/* Grafikler */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <ArrowRightLeft className="h-4 w-4 text-primary" /> Planlanan vs
              Gerçekleşen (Puan)
            </CardTitle>
            <CardDescription>Tüm sprintler için karşılaştırma</CardDescription>
          </CardHeader>
          <CardContent>
            <PlannedVsActualChart data={chartData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <HeartPulse className="h-4 w-4 text-primary" /> Sprint Sağlık
              Skoru
            </CardTitle>
            <CardDescription>{health.label} — 1-100 skala</CardDescription>
          </CardHeader>
          <CardContent>
            <HealthGauge score={health.score} label={health.label} />
            <div className="mt-3 space-y-2">
              {health.factors.map((f) => (
                <div key={f.name} className="text-xs">
                  <div className="flex items-center justify-between">
                    <span className="text-muted-foreground">
                      {f.name} (%{Math.round(f.weight * 100)})
                    </span>
                    <span className="font-medium">{f.value}/100</span>
                  </div>
                  <div className="mt-1 h-1.5 overflow-hidden rounded-full bg-secondary">
                    <div
                      className="h-full rounded-full bg-primary"
                      style={{ width: `${f.value}%` }}
                    />
                  </div>
                </div>
              ))}
            </div>
          </CardContent>
        </Card>
      </div>

      {/* Bonus: carryover trendi + yönetici detayı */}
      <div className="grid gap-6 lg:grid-cols-3">
        <Card className="lg:col-span-2">
          <CardHeader>
            <CardTitle className="flex items-center gap-2 text-sm">
              <Repeat className="h-4 w-4 text-primary" /> Sprintler Arası
              Geçişkenlik Trendi{" "}
              <Badge variant="muted" className="font-normal">
                Bonus
              </Badge>
            </CardTitle>
            <CardDescription>
              Sonraki sprinte devredilen görevlerin oranı
            </CardDescription>
          </CardHeader>
          <CardContent>
            <CarryoverChart data={carryoverData} />
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="text-sm">Süre Sapması</CardTitle>
            <CardDescription>{deviation.sprintName}</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3 text-sm">
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Planlanan süre</span>
              <span className="font-medium">{deviation.plannedDays} gün</span>
            </div>
            <div className="flex items-center justify-between">
              <span className="text-muted-foreground">Gerçekleşen süre</span>
              <span className="font-medium">{deviation.actualDays} gün</span>
            </div>
            <div className="flex items-center justify-between border-t border-border pt-3">
              <span className="text-muted-foreground">Devreden görevler</span>
              <span className="font-medium">
                {carryover.carriedKeys.length > 0
                  ? carryover.carriedKeys.join(", ")
                  : "Yok"}
              </span>
            </div>
            <RoleGate
              role="manager"
              fallback={
                <p className="rounded-lg bg-secondary/60 p-2 text-xs text-muted-foreground">
                  Detaylı yönetici metrikleri için &quot;Yönetici&quot; rolüne
                  geçin.
                </p>
              }
            >
              <div className="rounded-lg bg-accent/60 p-3 text-xs text-accent-foreground">
                <p className="font-medium">Yönetici notu</p>
                <p className="mt-1">
                  {health.score >= 85
                    ? "Sprint mükemmel sağlıkta; mevcut tempo korunabilir."
                    : health.score >= 65
                    ? "Sprint iyi durumda; küçük iyileştirmelerle mükemmele taşınabilir."
                    : health.score >= 45
                    ? "Riskli bölge: blokajları ve kapsam taşmasını gözden geçirin."
                    : "Kritik: planlama ve kapasite varsayımları yeniden değerlendirilmeli."}
                </p>
              </div>
            </RoleGate>
          </CardContent>
        </Card>
      </div>
    </div>
  );
}

function buildReviewText(
  review: SprintReview,
  deviation: DeviationMetric,
  carryover: CarryoverMetric,
  health: SprintHealth
): string {
  const lines: string[] = [];
  lines.push(review.headline);
  lines.push("=".repeat(50));
  lines.push(review.summary);
  lines.push("");
  lines.push("ÖNE ÇIKAN TESLİMLER:");
  review.highlights.forEach((h) => lines.push(`  • ${h}`));
  lines.push("");
  lines.push("METRİKLER:");
  lines.push(`  Tamamlanma oranı : %${review.completionRatePct}`);
  lines.push(
    `  Puan (Plan/Gerç.): ${deviation.plannedPoints}/${deviation.completedPoints} ` +
      `(sapma %${deviation.pointDeviationPct})`
  );
  lines.push(`  Geçişkenlik      : %${carryover.carryoverRatePct} ` +
    `(${carryover.carriedOverCount} görev)`);
  lines.push(`  Sprint sağlığı   : ${health.score}/100 (${health.label})`);
  return lines.join("\n");
}
