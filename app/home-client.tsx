"use client";

import {
  ListTodo,
  ShieldAlert,
  HeartPulse,
  Target,
  Users,
  CalendarDays,
} from "lucide-react";
import type { Sprint, SprintHealth, TeamMember } from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { StatCard } from "@/components/stat-card";
import { VelocityChart } from "@/components/charts/velocity-chart";
import { MemberAvatar } from "@/components/member-avatar";
import { cn, fmtDate } from "@/lib/utils";

interface Props {
  sprint: Sprint;
  health: SprintHealth;
  velocity: { sprintName: string; points: number }[];
  avgVelocity: number;
  backlogCount: number;
  blockerCount: number;
  team: TeamMember[];
  workDays: number;
}

export function HomeClient({
  sprint,
  health,
  velocity,
  avgVelocity,
  backlogCount,
  blockerCount,
  team,
  workDays,
}: Props) {
  const completionPct =
    sprint.plannedPoints === 0
      ? 0
      : Math.round((sprint.completedPoints / sprint.plannedPoints) * 100);

  return (
    <div className="space-y-6">
      {/* Aktif sprint başlığı */}
      <Card className="overflow-hidden">
        <div className="bg-gradient-to-r from-primary/10 to-accent p-6">
          <div className="flex flex-wrap items-center justify-between gap-3">
            <div>
              <div className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" />
                <span className="text-sm font-medium text-primary">
                  Aktif Sprint
                </span>
                <Badge variant="success">Devam ediyor</Badge>
              </div>
              <h2 className="mt-1 text-xl font-semibold">{sprint.name}</h2>
              <p className="text-sm text-muted-foreground">{sprint.goal}</p>
              <p className="mt-2 flex items-center gap-1.5 text-xs text-muted-foreground">
                <CalendarDays className="h-3.5 w-3.5" />
                {fmtDate(sprint.startDate)} - {fmtDate(sprint.endDate)}
                <span className="text-muted-foreground/60">·</span>
                <span>{workDays} iş günü (aylık sprint)</span>
              </p>
            </div>
            <div className="text-right">
              <p className="text-3xl font-bold text-primary">%{completionPct}</p>
              <p className="text-xs text-muted-foreground">
                {sprint.completedPoints}/{sprint.plannedPoints} SP tamamlandı
              </p>
            </div>
          </div>
        </div>
      </Card>

      {/* KPI'lar */}
      <div className="grid gap-4 sm:grid-cols-2 lg:grid-cols-4">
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
        <StatCard
          label="Ortalama Hız"
          value={`${avgVelocity.toFixed(1)} SP`}
          sub={`${velocity.length} sprint ortalaması`}
          icon={Target}
          accent="primary"
        />
        <StatCard
          label="Backlog"
          value={backlogCount}
          sub="planlanmayı bekleyen görev"
          icon={ListTodo}
          accent="primary"
        />
        <StatCard
          label="Aktif Blokaj"
          value={blockerCount}
          sub="AI çözüm önerisi mevcut"
          icon={ShieldAlert}
          accent={blockerCount > 0 ? "warning" : "success"}
        />
      </div>

      {/* Hız trendi (tam satır) */}
      <Card>
        <CardHeader>
          <CardTitle className="text-sm">Takım Hızı Trendi</CardTitle>
          <CardDescription>
            Son {velocity.length} tamamlanmış sprintin tamamlanan puanları
          </CardDescription>
        </CardHeader>
        <CardContent>
          <VelocityChart data={velocity} average={avgVelocity} />
        </CardContent>
      </Card>

      {/* Takım kapasite (tam satır) */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-primary" /> Takım Kapasite Durumu
          </CardTitle>
          <CardDescription>
            Bugün itibarıyla worklog girişine göre tamamlanma oranı (1 SP = 1
            gün worklog)
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m) => {
            const ratio =
              m.currentLoad === 0
                ? 0
                : Math.round((m.completedLoad / m.currentLoad) * 100);
            return (
              <div
                key={m.id}
                className="flex items-center gap-3 rounded-lg border border-border p-3"
              >
                <MemberAvatar name={m.name} color={m.avatarColor} />
                <div className="min-w-0 flex-1">
                  <div className="flex items-center justify-between">
                    <p className="truncate text-sm font-medium">{m.name}</p>
                    <span className="text-xs font-medium text-foreground">
                      %{ratio}
                    </span>
                  </div>
                  <p className="truncate text-[11px] text-muted-foreground">
                    {m.completedLoad}/{m.currentLoad} SP tamamlandı
                  </p>
                  <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                    <div
                      className={cn(
                        "h-full rounded-full",
                        ratio >= 80
                          ? "bg-success"
                          : ratio >= 50
                          ? "bg-warning"
                          : "bg-destructive"
                      )}
                      style={{ width: `${Math.min(100, ratio)}%` }}
                    />
                  </div>
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>
    </div>
  );
}
