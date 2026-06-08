"use client";

import * as React from "react";
import {
  Brain,
  Sparkles,
  Plus,
  Check,
  AlertTriangle,
  Gauge,
  ShieldAlert,
  CalendarDays,
  Target,
  Users,
  Pencil,
  X,
} from "lucide-react";
import type {
  BlockerSuggestion,
  JiraTask,
  PredictiveSize,
  Sprint,
  TeamMember,
} from "@/lib/types";
import {
  Card,
  CardContent,
  CardDescription,
  CardHeader,
  CardTitle,
} from "@/components/ui/card";
import { Badge } from "@/components/ui/badge";
import { Button } from "@/components/ui/button";
import { Progress } from "@/components/ui/progress";
import { CopyButton } from "@/components/copy-button";
import { MemberAvatar } from "@/components/member-avatar";
import {
  taskLean,
  eligibleMembers,
  assignPlannedTasks,
  type MemberAffinity,
} from "@/lib/ai/planning";
import type { SprintGoalSuggestion } from "@/lib/ai/goal";
import { fmtPct, fmtDate, cn } from "@/lib/utils";

interface Props {
  backlog: JiraTask[];
  predictions: PredictiveSize[];
  blockers: BlockerSuggestion[];
  team: TeamMember[];
  affinities: MemberAffinity[];
  plannedSprint: Sprint;
  previousSprints: Sprint[];
  workDays: number;
}

const taskTypeStyle: Record<string, "default" | "secondary" | "outline" | "success" | "warning" | "muted"> = {
  Development: "default",
  Analiz: "warning",
  Test: "secondary",
  İnceleme: "muted",
};

const severityMap = {
  high: { variant: "destructive" as const, label: "Yüksek" },
  medium: { variant: "warning" as const, label: "Orta" },
  low: { variant: "muted" as const, label: "Düşük" },
};

export function PlanlamaClient({
  backlog,
  predictions,
  blockers,
  team,
  affinities,
  plannedSprint,
  previousSprints,
  workDays,
}: Props) {
  const [sized, setSized] = React.useState(false);
  const [plannedKeys, setPlannedKeys] = React.useState<Set<string>>(new Set());
  const [goal, setGoal] = React.useState<SprintGoalSuggestion | null>(null);
  const [goalLoading, setGoalLoading] = React.useState(false);
  // Manuel SP ve kişi atamaları (otomatik öneriyi geçersiz kılar)
  const [manualPoints, setManualPoints] = React.useState<Map<string, number>>(
    new Map()
  );
  const [manualAssignee, setManualAssignee] = React.useState<
    Map<string, string>
  >(new Map());
  const [editingKey, setEditingKey] = React.useState<string | null>(null);

  const predByKey = React.useMemo(() => {
    const m = new Map<string, PredictiveSize>();
    predictions.forEach((p) => m.set(p.key, p));
    return m;
  }, [predictions]);

  const memberById = React.useMemo(() => {
    const m = new Map<string, TeamMember>();
    team.forEach((t) => m.set(t.id, t));
    return m;
  }, [team]);

  const affinityByMember = React.useMemo(() => {
    const m = new Map<string, MemberAffinity>();
    affinities.forEach((a) => m.set(a.memberId, a));
    return m;
  }, [affinities]);

  const togglePlan = (key: string) => {
    setPlannedKeys((prev) => {
      const next = new Set(prev);
      if (next.has(key)) {
        next.delete(key);
        // Plandan çıkınca manuel düzenlemeleri de temizle
        setManualPoints((mp) => {
          const n = new Map(mp);
          n.delete(key);
          return n;
        });
        setManualAssignee((ma) => {
          const n = new Map(ma);
          n.delete(key);
          return n;
        });
        if (editingKey === key) setEditingKey(null);
      } else {
        next.add(key);
      }
      return next;
    });
  };

  // Görevin geçerli SP'si: manuel > tahmin (boyutlandırıldıysa) > 0
  const effectivePoints = React.useCallback(
    (key: string): number => {
      if (manualPoints.has(key)) return manualPoints.get(key)!;
      if (sized) return predByKey.get(key)?.predictedPoints ?? 0;
      return 0;
    },
    [manualPoints, sized, predByKey]
  );

  const plannedTasks = backlog.filter((t) => plannedKeys.has(t.key));
  const plannedPoints = plannedTasks.reduce(
    (s, t) => s + effectivePoints(t.key),
    0
  );

  // Efor tabanlı SP limiti: (sprint iş günü) × kişi sayısı. 1 SP = 1 iş günü.
  const perPersonCapacity = workDays;
  const memberCount = team.length;
  const spLimit = perPersonCapacity * memberCount;
  const overCapacity = plannedPoints > spLimit;
  const overflowSp = Math.max(0, plannedPoints - spLimit);
  const fillPct = spLimit === 0 ? 0 : (plannedPoints / spLimit) * 100;

  // Görevleri kişilere ata (manuel atamalar korunur), kalan SP'leri güncelle
  const assignmentResult = React.useMemo(() => {
    if (plannedTasks.length === 0) return null;
    const inputs = plannedTasks.map((t) => ({
      key: t.key,
      points: effectivePoints(t.key),
      type: t.type,
      lean: taskLean(t.labels, t.title),
    }));
    const manual: Record<string, string> = {};
    manualAssignee.forEach((v, k) => {
      if (plannedKeys.has(k)) manual[k] = v;
    });
    return assignPlannedTasks(
      inputs,
      team,
      affinities,
      perPersonCapacity,
      manual
    );
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [
    plannedKeys,
    manualPoints,
    manualAssignee,
    sized,
    predByKey,
    team,
    affinities,
    perPersonCapacity,
  ]);

  const assignByKey = React.useMemo(() => {
    const m = new Map<string, string>();
    assignmentResult?.assignments.forEach((a) => m.set(a.key, a.memberId));
    return m;
  }, [assignmentResult]);

  const manualByKey = React.useMemo(() => {
    const m = new Map<string, boolean>();
    assignmentResult?.assignments.forEach((a) => m.set(a.key, a.manual));
    return m;
  }, [assignmentResult]);

  const loadByMember = React.useMemo(() => {
    const m = new Map<
      string,
      { assigned: number; free: number; capacity: number }
    >();
    if (assignmentResult) {
      assignmentResult.loads.forEach((l) =>
        m.set(l.memberId, {
          assigned: l.assigned,
          free: l.free,
          capacity: l.capacity,
        })
      );
    } else {
      team.forEach((t) =>
        m.set(t.id, {
          assigned: 0,
          free: perPersonCapacity,
          capacity: perPersonCapacity,
        })
      );
    }
    return m;
  }, [assignmentResult, team, perPersonCapacity]);

  const plannedTasksForGoal = backlog.filter((t) => plannedKeys.has(t.key));

  React.useEffect(() => {
    if (plannedTasksForGoal.length === 0) {
      setGoal(null);
      return;
    }
    let cancelled = false;
    setGoalLoading(true);
    fetch("/api/ai/sprint-goal", {
      method: "POST",
      headers: { "Content-Type": "application/json" },
      body: JSON.stringify({ tasks: plannedTasksForGoal, previousSprints }),
    })
      .then((r) => r.json())
      .then((data) => {
        if (!cancelled) setGoal(data);
      })
      .catch(() => {
        if (!cancelled) setGoal(null);
      })
      .finally(() => {
        if (!cancelled) setGoalLoading(false);
      });
    return () => {
      cancelled = true;
    };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [plannedKeys]);

  // Bir görev kişilere atanmış/efor verisi gösterilebilir mi?
  const showAssignment = (key: string): boolean =>
    sized || manualPoints.has(key) || manualAssignee.has(key);

  const setPointsFor = (key: string, value: number) => {
    setManualPoints((prev) => {
      const next = new Map(prev);
      next.set(key, value);
      return next;
    });
  };

  const setAssigneeFor = (key: string, memberId: string) => {
    setManualAssignee((prev) => {
      const next = new Map(prev);
      if (memberId) next.set(key, memberId);
      else next.delete(key);
      return next;
    });
  };

  const resetManual = (key: string) => {
    setManualPoints((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
    setManualAssignee((prev) => {
      const next = new Map(prev);
      next.delete(key);
      return next;
    });
  };

  const planReport = buildPlanReport({
    tasks: plannedTasks,
    pointsByKey: new Map(plannedTasks.map((t) => [t.key, effectivePoints(t.key)])),
    spLimit,
    overflowSp,
    sprint: plannedSprint,
    workDays,
    memberCount,
    goal,
    assignByKey,
    manualByKey,
    memberById,
  });

  return (
    <div className="space-y-6">
      {/* Sprint bilgisi + kapasite */}
      <div className="grid gap-6 lg:grid-cols-2">
        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <CalendarDays className="h-4 w-4 text-primary" /> Planlanacak
              Sprint
            </CardTitle>
            <CardDescription>Bir sonraki sprint için planlama</CardDescription>
          </CardHeader>
          <CardContent className="space-y-3">
            <div className="flex items-center justify-between">
              <span className="text-2xl font-semibold">
                {plannedSprint.name}
              </span>
              <Badge variant="secondary">Planlanıyor</Badge>
            </div>
            <div className="grid grid-cols-2 gap-3 text-sm">
              <div className="rounded-lg border border-border p-3">
                <p className="text-[11px] text-muted-foreground">Başlangıç</p>
                <p className="font-medium">{fmtDate(plannedSprint.startDate)}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-[11px] text-muted-foreground">Bitiş</p>
                <p className="font-medium">{fmtDate(plannedSprint.endDate)}</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-[11px] text-muted-foreground">İş günü</p>
                <p className="font-medium">{workDays} gün</p>
              </div>
              <div className="rounded-lg border border-border p-3">
                <p className="text-[11px] text-muted-foreground">Takım</p>
                <p className="font-medium">{memberCount} kişi</p>
              </div>
            </div>
          </CardContent>
        </Card>

        <Card>
          <CardHeader>
            <CardTitle className="flex items-center gap-2">
              <Gauge className="h-4 w-4 text-primary" /> Planlama Kapasitesi
              (Efor)
            </CardTitle>
            <CardDescription>
              SP Limiti = İş günü × Kişi sayısı ({workDays} × {memberCount} ={" "}
              {spLimit})
            </CardDescription>
          </CardHeader>
          <CardContent className="space-y-4">
            <div className="flex items-baseline justify-between">
              <span className="text-3xl font-bold">
                {plannedPoints}
                <span className="text-base font-normal text-muted-foreground">
                  {" "}
                  / {spLimit} SP
                </span>
              </span>
              <Badge variant={overCapacity ? "destructive" : "success"}>
                {overCapacity ? `${overflowSp} SP aşım` : "Uygun"}
              </Badge>
            </div>
            <Progress
              value={fillPct}
              indicatorClassName={
                overCapacity ? "bg-destructive" : "bg-success"
              }
            />
            <p className="text-xs text-muted-foreground">
              {plannedTasks.length} görev seçildi. 1 SP = 1 iş günü efor.
            </p>
            {overCapacity && (
              <div className="flex items-start gap-2 rounded-lg bg-destructive/10 p-3 text-xs text-destructive">
                <AlertTriangle className="mt-0.5 h-4 w-4 shrink-0" />
                <span>
                  Kapasite <span className="font-semibold">{overflowSp} SP</span>{" "}
                  aşıldı ({plannedPoints} / {spLimit} SP). Yaklaşık{" "}
                  {overflowSp} iş günü fazla efor planlandı; bazı görevleri
                  sonraki sprinte bırakmayı değerlendirin.
                </span>
              </div>
            )}
          </CardContent>
        </Card>
      </div>

      {/* AI sprint hedefi */}
      {(goal || goalLoading) && (
        <Card>
          <CardHeader className="flex-row items-start justify-between space-y-0">
            <div>
              <CardTitle className="flex items-center gap-2">
                <Target className="h-4 w-4 text-primary" /> AI Sprint Hedefi
              </CardTitle>
              <CardDescription>
                Gemini ile seçilen görevlere göre önerilen hedef
              </CardDescription>
            </div>
            {goal && <Badge variant="secondary">{goal.theme}</Badge>}
          </CardHeader>
          <CardContent className="space-y-2">
            {goalLoading ? (
              <div className="flex items-center gap-2 text-sm text-muted-foreground">
                <Sparkles className="h-4 w-4 animate-spin" />
                Gemini hedef oluşturuyor…
              </div>
            ) : goal ? (
              <>
                <div className="rounded-lg bg-accent/60 p-4">
                  <p className="flex items-start gap-2 font-medium text-accent-foreground">
                    <Sparkles className="mt-0.5 h-4 w-4 shrink-0" />
                    {goal.goal}
                  </p>
                </div>
                <p className="text-xs text-muted-foreground">
                  <span className="font-medium text-foreground">Gerekçe:</span>{" "}
                  {goal.rationale}
                </p>
              </>
            ) : null}
          </CardContent>
        </Card>
      )}

      {/* Sprint üyeleri & kapasite dağılımı */}
      <Card>
        <CardHeader>
          <CardTitle className="flex items-center gap-2 text-sm">
            <Users className="h-4 w-4 text-primary" /> Sprint Üyeleri &amp;
            Kapasite
          </CardTitle>
          <CardDescription>
            Ekip yalnızca developer ve analistlerden oluşur. Atama sonrası
            dolu/boş SP güncellenir. Manuel düzenleme için görev kartındaki
            &quot;Düzenle&quot;yi kullanın.
          </CardDescription>
        </CardHeader>
        <CardContent className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
          {team.map((m) => {
            const l = loadByMember.get(m.id)!;
            const aff = affinityByMember.get(m.id);
            const ratio =
              l.capacity === 0
                ? 0
                : Math.round((l.assigned / l.capacity) * 100);
            return (
              <div key={m.id} className="rounded-lg border border-border p-3">
                <div className="flex items-center gap-3">
                  <MemberAvatar name={m.name} color={m.avatarColor} />
                  <div className="min-w-0 flex-1">
                    <p className="truncate text-sm font-medium">{m.name}</p>
                    <div className="mt-0.5 flex items-center gap-1 truncate text-[11px] text-muted-foreground">
                      <Badge
                        variant={m.role === "Developer" ? "secondary" : "warning"}
                        className="px-1.5 py-0 text-[10px]"
                      >
                        {m.role}
                      </Badge>
                      {m.role === "Developer" && aff && (
                        <span className="truncate">{aff.label}</span>
                      )}
                    </div>
                  </div>
                </div>
                <div className="mt-2 flex items-center justify-between text-xs">
                  <span className="font-medium text-foreground">
                    {l.assigned} SP dolu
                  </span>
                  <span className="text-muted-foreground">{l.free} SP boş</span>
                </div>
                <div className="mt-1.5 h-2 overflow-hidden rounded-full bg-secondary">
                  <div
                    className={cn(
                      "h-full rounded-full",
                      ratio >= 100
                        ? "bg-destructive"
                        : ratio >= 80
                        ? "bg-warning"
                        : "bg-success"
                    )}
                    style={{ width: `${Math.min(100, ratio)}%` }}
                  />
                </div>
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Backlog + predictive sizing */}
      <Card>
        <CardHeader className="flex-row items-center justify-between space-y-0">
          <div>
            <CardTitle className="flex items-center gap-2">
              <Brain className="h-4 w-4 text-primary" /> Backlog &amp; Tahmini
              Boyutlandırma
            </CardTitle>
            <CardDescription>
              Jira&apos;dan salt-okunur çekilen backlog. AI, geçmiş sprint
              verisinden boyut tahmini üretir.
            </CardDescription>
          </div>
          <Button
            onClick={() => setSized((s) => !s)}
            variant={sized ? "outline" : "default"}
          >
            <Sparkles className="h-4 w-4" />
            {sized ? "Tahminleri Gizle" : "Tahmini Boyutlandır (AI)"}
          </Button>
        </CardHeader>
        <CardContent className="space-y-2">
          {backlog.map((task) => {
            const pred = predByKey.get(task.key);
            const planned = plannedKeys.has(task.key);
            const assignedId = assignByKey.get(task.key);
            const assignedMember = assignedId
              ? memberById.get(assignedId)
              : undefined;
            const isManualAssignee = manualAssignee.has(task.key);
            const isManualPoints = manualPoints.has(task.key);
            const pts = effectivePoints(task.key);
            const editing = editingKey === task.key;
            const eligible = eligibleMembers(task.type, team);
            return (
              <div
                key={task.key}
                className="rounded-lg border border-border transition-colors hover:bg-secondary/40"
              >
                <div className="flex flex-col gap-3 p-4 md:flex-row md:items-center">
                  <div className="min-w-0 flex-1">
                    <div className="flex flex-wrap items-center gap-2">
                      <span className="font-mono text-xs text-muted-foreground">
                        {task.key}
                      </span>
                      <Badge variant={taskTypeStyle[task.type] ?? "outline"}>
                        {task.type}
                      </Badge>
                      {task.blockedReason && (
                        <Badge variant="destructive">
                          <ShieldAlert className="mr-1 h-3 w-3" /> Bloklu
                        </Badge>
                      )}
                    </div>
                    <p className="mt-1 font-medium leading-snug">
                      {task.title}
                    </p>
                    <div className="mt-1.5 flex flex-wrap gap-1">
                      {task.labels.map((l) => (
                        <Badge key={l} variant="muted" className="font-normal">
                          {l}
                        </Badge>
                      ))}
                    </div>
                    {sized && pred && (
                      <p className="mt-2 text-xs text-muted-foreground">
                        <span className="font-medium text-foreground">
                          Gerekçe:
                        </span>{" "}
                        {pred.rationale}
                      </p>
                    )}
                  </div>

                  <div className="flex items-center gap-4 md:w-[26rem] md:justify-end">
                    <div className="text-center">
                      <p className="text-[11px] text-muted-foreground">
                        Boyut (SP)
                      </p>
                      {showAssignment(task.key) ? (
                        <div className="flex flex-col items-center">
                          <span className="text-xl font-bold text-primary">
                            {pts} SP
                          </span>
                          <span className="text-[11px] text-muted-foreground">
                            {isManualPoints
                              ? "Manuel"
                              : sized && pred
                              ? `Güven ${fmtPct(pred.confidence)}`
                              : ""}
                          </span>
                        </div>
                      ) : (
                        <span className="text-xl font-bold text-muted-foreground">
                          ?
                        </span>
                      )}
                    </div>
                    {planned && showAssignment(task.key) && assignedMember && (
                      <div className="text-center">
                        <p className="text-[11px] text-muted-foreground">
                          Atanan
                        </p>
                        <div className="mt-1 flex flex-col items-center gap-1">
                          <MemberAvatar
                            name={assignedMember.name}
                            color={assignedMember.avatarColor}
                            size="sm"
                          />
                          <span className="text-[11px] text-muted-foreground">
                            {assignedMember.name.split(" ")[0]}
                            {isManualAssignee && (
                              <span className="ml-0.5 text-primary">●</span>
                            )}
                          </span>
                        </div>
                      </div>
                    )}
                    <div className="flex flex-col gap-1.5">
                      <Button
                        size="sm"
                        variant={planned ? "success" : "outline"}
                        onClick={() => togglePlan(task.key)}
                      >
                        {planned ? (
                          <>
                            <Check className="h-3.5 w-3.5" /> Eklendi
                          </>
                        ) : (
                          <>
                            <Plus className="h-3.5 w-3.5" /> Sprint&apos;e Ekle
                          </>
                        )}
                      </Button>
                      {planned && (
                        <Button
                          size="sm"
                          variant="ghost"
                          onClick={() =>
                            setEditingKey((k) =>
                              k === task.key ? null : task.key
                            )
                          }
                        >
                          {editing ? (
                            <>
                              <X className="h-3.5 w-3.5" /> Kapat
                            </>
                          ) : (
                            <>
                              <Pencil className="h-3.5 w-3.5" /> Düzenle
                            </>
                          )}
                        </Button>
                      )}
                    </div>
                  </div>
                </div>

                {planned && editing && (
                  <div className="border-t border-border bg-secondary/30 p-4">
                    <div className="flex flex-col gap-3 sm:flex-row sm:items-end">
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-medium text-muted-foreground">
                          Manuel SP
                        </label>
                        <input
                          type="number"
                          min={0}
                          max={spLimit}
                          value={
                            manualPoints.get(task.key) ??
                            (sized ? pred?.predictedPoints ?? 1 : 1)
                          }
                          onChange={(e) =>
                            setPointsFor(
                              task.key,
                              Math.max(0, Number(e.target.value) || 0)
                            )
                          }
                          className="h-9 w-28 rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        />
                      </div>
                      <div className="flex flex-col gap-1">
                        <label className="text-[11px] font-medium text-muted-foreground">
                          Manuel atama ({task.type})
                        </label>
                        <select
                          value={
                            manualAssignee.get(task.key) ?? assignedId ?? ""
                          }
                          onChange={(e) =>
                            setAssigneeFor(task.key, e.target.value)
                          }
                          className="h-9 min-w-[14rem] rounded-md border border-input bg-card px-3 text-sm focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-ring"
                        >
                          <option value="">Otomatik (AI önerisi)</option>
                          {eligible.map((m) => (
                            <option key={m.id} value={m.id}>
                              {m.name} — {m.role}
                            </option>
                          ))}
                        </select>
                      </div>
                      <Button
                        size="sm"
                        variant="outline"
                        onClick={() => resetManual(task.key)}
                      >
                        Sıfırla
                      </Button>
                    </div>
                    <p className="mt-2 text-[11px] text-muted-foreground">
                      Bu görev tipi ({task.type}) için uygun roller:{" "}
                      <span className="font-medium text-foreground">
                        {eligible.map((m) => m.name).join(", ")}
                      </span>
                      . Manuel SP ve atama otomatik öneriyi geçersiz kılar.
                    </p>
                  </div>
                )}
              </div>
            );
          })}
        </CardContent>
      </Card>

      {/* Planlama özeti & rapor */}
      {plannedTasks.length > 0 && (
        <Card>
          <CardHeader className="flex-row items-center justify-between space-y-0">
            <div>
              <CardTitle>Sprint Planı Özeti</CardTitle>
              <CardDescription>
                Seçilen görevler ve tahmini toplam yük
              </CardDescription>
            </div>
            <CopyButton text={planReport} label="Planı Kopyala" />
          </CardHeader>
          <CardContent>
            <pre className="whitespace-pre-wrap rounded-lg bg-secondary/60 p-4 text-xs leading-relaxed text-foreground">
              {planReport}
            </pre>
          </CardContent>
        </Card>
      )}

      {/* Bonus: blocker çözüm önerileri */}
      {blockers.length > 0 && (
        <div>
          <h2 className="mb-3 flex items-center gap-2 text-sm font-semibold">
            <ShieldAlert className="h-4 w-4 text-destructive" />
            AI Blokaj Çözüm Önerileri{" "}
            <Badge variant="muted" className="font-normal">
              Bonus
            </Badge>
          </h2>
          <div className="grid gap-4 md:grid-cols-2">
            {blockers.map((b) => {
              const sev = severityMap[b.severity];
              return (
                <Card key={b.key}>
                  <CardHeader>
                    <div className="flex items-center justify-between">
                      <span className="font-mono text-xs text-muted-foreground">
                        {b.key}
                      </span>
                      <Badge variant={sev.variant}>{sev.label} öncelik</Badge>
                    </div>
                    <CardTitle className="text-sm font-medium leading-snug">
                      {b.reason}
                    </CardTitle>
                  </CardHeader>
                  <CardContent>
                    <ul className="space-y-2">
                      {b.suggestions.map((s, i) => (
                        <li
                          key={i}
                          className="flex items-start gap-2 text-sm text-muted-foreground"
                        >
                          <Sparkles className="mt-0.5 h-3.5 w-3.5 shrink-0 text-primary" />
                          {s}
                        </li>
                      ))}
                    </ul>
                  </CardContent>
                </Card>
              );
            })}
          </div>
        </div>
      )}
    </div>
  );
}

function buildPlanReport({
  tasks,
  pointsByKey,
  spLimit,
  overflowSp,
  sprint,
  workDays,
  memberCount,
  goal,
  assignByKey,
  manualByKey,
  memberById,
}: {
  tasks: JiraTask[];
  pointsByKey: Map<string, number>;
  spLimit: number;
  overflowSp: number;
  sprint: Sprint;
  workDays: number;
  memberCount: number;
  goal: SprintGoalSuggestion | null;
  assignByKey: Map<string, string>;
  manualByKey: Map<string, boolean>;
  memberById: Map<string, TeamMember>;
}): string {
  const lines: string[] = [];
  lines.push("SPRINT PLANI — AI + Manuel Planlama");
  lines.push("=".repeat(48));
  lines.push(`Sprint   : ${sprint.name}`);
  lines.push(
    `Tarih    : ${fmtDate(sprint.startDate)} - ${fmtDate(sprint.endDate)}`
  );
  lines.push(
    `Kapasite : ${workDays} iş günü × ${memberCount} kişi = ${spLimit} SP`
  );
  if (goal) {
    lines.push(`Hedef    : ${goal.goal}`);
    lines.push(`Gerekçe  : ${goal.rationale}`);
  }
  lines.push("-".repeat(48));
  let total = 0;
  tasks.forEach((t) => {
    const pts = pointsByKey.get(t.key) ?? 0;
    total += pts;
    const memberId = assignByKey.get(t.key);
    const assignee = memberId
      ? memberById.get(memberId)?.name ?? "—"
      : "—";
    const flag = manualByKey.get(t.key) ? " (manuel)" : "";
    lines.push(
      `${t.key} | ${t.type} | ${pts} SP | ${assignee}${flag} | ${t.title}`
    );
  });
  lines.push("-".repeat(48));
  lines.push(`Toplam efor        : ${total} SP (iş günü)`);
  lines.push(`Efor kapasitesi    : ${spLimit} SP (iş günü)`);
  lines.push(
    `Durum              : ${
      overflowSp > 0 ? `KAPASİTE AŞILDI — ${overflowSp} SP aşım ⚠` : "Uygun ✓"
    }`
  );
  return lines.join("\n");
}
