"use client";

import * as React from "react";
import {
  GitBranch,
  Sparkles,
  Users,
  Layers,
  Trophy,
  ArrowRight,
} from "lucide-react";
import type {
  Discipline,
  JiraTask,
  SkillMatrixEntry,
  TeamMember,
} from "@/lib/types";
import { predictSize } from "@/lib/ai/sizing";
import { decompose } from "@/lib/ai/decompose";
import { suggestAssignments } from "@/lib/ai/assignment";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { MemberAvatar } from "@/components/member-avatar";
import { CopyButton } from "@/components/copy-button";
import { cn } from "@/lib/utils";

interface Props {
  backlog: JiraTask[];
  sizedHistory: JiraTask[];
  team: TeamMember[];
  skillMatrix: SkillMatrixEntry[];
}

const disciplineStyle: Record<Discipline, string> = {
  Frontend: "bg-indigo-100 text-indigo-700",
  Backend: "bg-sky-100 text-sky-700",
  Database: "bg-rose-100 text-rose-700",
  Test: "bg-amber-100 text-amber-700",
  DevOps: "bg-emerald-100 text-emerald-700",
};

export function GorevClient({
  backlog,
  sizedHistory,
  team,
  skillMatrix,
}: Props) {
  const [selectedKey, setSelectedKey] = React.useState<string | null>(
    backlog[0]?.key ?? null
  );

  const memberById = React.useMemo(() => {
    const m = new Map<string, TeamMember>();
    team.forEach((t) => m.set(t.id, t));
    return m;
  }, [team]);

  const result = React.useMemo(() => {
    if (!selectedKey) return null;
    const task = backlog.find((t) => t.key === selectedKey);
    if (!task) return null;
    const size =
      task.storyPoints ?? predictSize(task, sizedHistory).predictedPoints;
    const subtasks = decompose(task, size);
    const assignments = suggestAssignments(subtasks, team, skillMatrix);
    return { task, size, subtasks, assignments };
  }, [selectedKey, backlog, sizedHistory, team, skillMatrix]);

  const report = result
    ? buildReport(result, memberById)
    : "";

  return (
    <div className="grid gap-6 lg:grid-cols-[300px_1fr]">
      {/* Sol: görev seçimi */}
      <Card className="h-fit">
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Layers className="h-4 w-4 text-primary" /> Backlog Görevleri
          </CardTitle>
          <CardDescription>Kırılım için bir görev seçin</CardDescription>
        </CardHeader>
        <CardContent className="space-y-1.5">
          {backlog.map((t) => (
            <button
              key={t.key}
              onClick={() => setSelectedKey(t.key)}
              className={cn(
                "w-full rounded-lg border p-3 text-left transition-colors",
                selectedKey === t.key
                  ? "border-primary bg-accent"
                  : "border-border hover:bg-secondary/50"
              )}
            >
              <div className="flex items-center justify-between">
                <span className="font-mono text-xs text-muted-foreground">
                  {t.key}
                </span>
                <Badge variant="outline">{t.type}</Badge>
              </div>
              <p className="mt-1 text-sm font-medium leading-snug line-clamp-2">
                {t.title}
              </p>
            </button>
          ))}
        </CardContent>
      </Card>

      {/* Sağ: kırılım sonucu */}
      <div className="space-y-6">
        {result && (
          <>
            <Card>
              <CardHeader className="flex-row items-start justify-between space-y-0">
                <div className="min-w-0">
                  <CardTitle className="flex items-center gap-2">
                    <GitBranch className="h-4 w-4 text-primary" />
                    Otomatik Görev Kırılımı
                  </CardTitle>
                  <CardDescription className="mt-1">
                    <span className="font-mono">{result.task.key}</span> —{" "}
                    {result.task.title}
                  </CardDescription>
                </div>
                <div className="flex items-center gap-2">
                  <Badge variant="secondary">
                    Üst boyut: {result.size} SP
                    {result.task.storyPoints == null && " (AI tahmini)"}
                  </Badge>
                </div>
              </CardHeader>
              <CardContent>
                <div className="flex items-center gap-2 rounded-lg bg-accent/60 p-3 text-xs text-accent-foreground">
                  <Sparkles className="h-4 w-4 shrink-0" />
                  AI, görevi {result.subtasks.length} mantıklı teknik alt göreve
                  böldü ve yetkinlik + kapasiteye göre en uygun kişilere atadı.
                </div>
              </CardContent>
            </Card>

            {/* Alt görevler + atama */}
            <Card>
              <CardHeader className="flex-row items-center justify-between space-y-0">
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-primary" /> Alt Görevler &amp;
                  Akıllı Atama
                </CardTitle>
                <CopyButton text={report} />
              </CardHeader>
              <CardContent className="space-y-3">
                {result.subtasks.map((sub) => {
                  const asg = result.assignments.find(
                    (a) => a.subtaskId === sub.id
                  )!;
                  const member = memberById.get(asg.memberId)!;
                  return (
                    <div
                      key={sub.id}
                      className="rounded-lg border border-border p-4"
                    >
                      <div className="flex flex-col gap-3 md:flex-row md:items-center md:justify-between">
                        <div className="min-w-0 flex-1">
                          <div className="flex items-center gap-2">
                            <span
                              className={cn(
                                "rounded-md px-2 py-0.5 text-[11px] font-semibold",
                                disciplineStyle[sub.discipline]
                              )}
                            >
                              {sub.discipline}
                            </span>
                            <span className="font-mono text-[11px] text-muted-foreground">
                              {sub.id}
                            </span>
                            <Badge variant="muted">{sub.estimatePoints} SP</Badge>
                          </div>
                          <p className="mt-1.5 text-sm font-medium">
                            {sub.title}
                          </p>
                        </div>

                        <div className="flex items-center gap-3 md:w-72 md:justify-end">
                          <div className="text-right">
                            <div className="flex items-center justify-end gap-2">
                              <MemberAvatar
                                name={member.name}
                                color={member.avatarColor}
                                size="sm"
                              />
                              <div className="leading-tight">
                                <p className="text-sm font-medium">
                                  {member.name}
                                </p>
                                <p className="text-[11px] text-muted-foreground">
                                  Uyum skoru {asg.score}/100
                                </p>
                              </div>
                            </div>
                          </div>
                        </div>
                      </div>

                      <p className="mt-2 text-xs text-muted-foreground">
                        <Trophy className="mr-1 inline h-3 w-3 text-warning" />
                        {asg.reason}
                      </p>

                      {asg.alternatives.length > 0 && (
                        <div className="mt-2 flex items-center gap-2 text-[11px] text-muted-foreground">
                          <span>Alternatifler:</span>
                          {asg.alternatives.map((alt) => {
                            const am = memberById.get(alt.memberId)!;
                            return (
                              <span
                                key={alt.memberId}
                                className="inline-flex items-center gap-1 rounded-full bg-secondary px-2 py-0.5"
                              >
                                <MemberAvatar
                                  name={am.name}
                                  color={am.avatarColor}
                                  size="sm"
                                  className="!h-4 !w-4 !text-[8px]"
                                />
                                {am.name.split(" ")[0]} ({alt.score})
                              </span>
                            );
                          })}
                        </div>
                      )}
                    </div>
                  );
                })}
              </CardContent>
            </Card>

            {/* Takım kapasite görünümü */}
            <Card>
              <CardHeader>
                <CardTitle className="flex items-center gap-2 text-sm">
                  <Users className="h-4 w-4 text-primary" /> Takım Kapasite
                  Durumu
                </CardTitle>
                <CardDescription>
                  Mevcut sprint yükü / kapasite (atama önerileri bu dengeyi
                  gözetir)
                </CardDescription>
              </CardHeader>
              <CardContent className="grid gap-3 sm:grid-cols-2">
                {team.map((m) => {
                  const ratio = Math.round((m.currentLoad / m.capacity) * 100);
                  return (
                    <div
                      key={m.id}
                      className="flex items-center gap-3 rounded-lg border border-border p-3"
                    >
                      <MemberAvatar name={m.name} color={m.avatarColor} />
                      <div className="min-w-0 flex-1">
                        <div className="flex items-center justify-between">
                          <p className="truncate text-sm font-medium">
                            {m.name}
                          </p>
                          <span className="text-xs text-muted-foreground">
                            {m.currentLoad}/{m.capacity} SP
                          </span>
                        </div>
                        <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                          <div
                            className={cn(
                              "h-full rounded-full",
                              ratio >= 90
                                ? "bg-destructive"
                                : ratio >= 70
                                ? "bg-warning"
                                : "bg-success"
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
          </>
        )}
      </div>
    </div>
  );
}

function buildReport(
  result: {
    task: JiraTask;
    size: number;
    subtasks: { id: string; title: string; discipline: string; estimatePoints: number }[];
    assignments: { subtaskId: string; memberId: string; score: number }[];
  },
  memberById: Map<string, TeamMember>
): string {
  const lines: string[] = [];
  lines.push(`GÖREV KIRILIMI RAPORU — ${result.task.key}`);
  lines.push(result.task.title);
  lines.push("=".repeat(48));
  lines.push(`Üst görev boyutu: ${result.size} SP`);
  lines.push("");
  lines.push("Alt görevler ve atamalar:");
  result.subtasks.forEach((s, i) => {
    const asg = result.assignments.find((a) => a.subtaskId === s.id)!;
    const member = memberById.get(asg.memberId)!;
    lines.push(
      `${i + 1}. [${s.discipline}] ${s.title} — ${s.estimatePoints} SP ` +
        `→ ${member.name} (uyum ${asg.score}/100)`
    );
  });
  return lines.join("\n");
}
