"use client";

import { usePathname } from "next/navigation";
import { RoleSwitch } from "./role-switch";

const TITLES: Record<string, { title: string; subtitle: string }> = {
  "/": {
    title: "Genel Bakış",
    subtitle: "Aktif sprint sağlığı ve takım durumu",
  },
  "/planlama": {
    title: "Akıllı Planlama",
    subtitle: "Backlog'dan tahmini boyutlandırma ve sprint planlama",
  },
  "/gorev-kirilimi": {
    title: "Görev Kırılımı & Akıllı Atama",
    subtitle: "Otomatik alt görev üretimi ve kapasiteye göre atama",
  },
  "/sprint-review": {
    title: "AI Sprint Review",
    subtitle: "Otomatik demo raporu ve yönetici metrikleri",
  },
};

export function Header() {
  const pathname = usePathname();
  const meta =
    TITLES[pathname] ??
    TITLES[Object.keys(TITLES).find((k) => k !== "/" && pathname.startsWith(k)) ?? "/"];

  return (
    <header className="flex h-16 items-center justify-between border-b border-border bg-card px-6">
      <div>
        <h1 className="text-lg font-semibold leading-tight">{meta.title}</h1>
        <p className="text-xs text-muted-foreground">{meta.subtitle}</p>
      </div>
      <RoleSwitch />
    </header>
  );
}
