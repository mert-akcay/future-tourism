"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import {
  LayoutDashboard,
  Brain,
  GitBranch,
  ClipboardCheck,
} from "lucide-react";
import { cn } from "@/lib/utils";

const NAV = [
  {
    href: "/",
    label: "Genel Bakış",
    icon: LayoutDashboard,
    desc: "Özet panel",
  },
  {
    href: "/planlama",
    label: "Akıllı Planlama",
    icon: Brain,
    desc: "Predictive sizing",
  },
  {
    href: "/gorev-kirilimi",
    label: "Görev Kırılımı",
    icon: GitBranch,
    desc: "Alt görev & atama",
  },
  {
    href: "/sprint-review",
    label: "Sprint Review",
    icon: ClipboardCheck,
    desc: "AI rapor & metrikler",
  },
];

export function Sidebar() {
  const pathname = usePathname();

  return (
    <aside className="hidden w-64 shrink-0 flex-col border-r border-border bg-card md:flex">
      <div className="flex h-16 items-center gap-2 border-b border-border px-5">
        <div className="flex h-9 w-9 items-center justify-center rounded-lg bg-primary text-primary-foreground">
          <Brain className="h-5 w-5" />
        </div>
        <div className="leading-tight">
          <p className="text-sm font-semibold">Scrum Asistanı</p>
          <p className="text-xs text-muted-foreground">AI Destekli Panel</p>
        </div>
      </div>

      <nav className="flex-1 space-y-1 p-3">
        {NAV.map((item) => {
          const active =
            item.href === "/"
              ? pathname === "/"
              : pathname.startsWith(item.href);
          const Icon = item.icon;
          return (
            <Link
              key={item.href}
              href={item.href}
              className={cn(
                "flex items-center gap-3 rounded-lg px-3 py-2.5 text-sm transition-colors",
                active
                  ? "bg-accent text-accent-foreground font-medium"
                  : "text-muted-foreground hover:bg-secondary hover:text-foreground"
              )}
            >
              <Icon className="h-4 w-4 shrink-0" />
              <div className="leading-tight">
                <div>{item.label}</div>
                <div className="text-[11px] opacity-70">{item.desc}</div>
              </div>
            </Link>
          );
        })}
      </nav>

      <div className="border-t border-border p-4 text-[11px] text-muted-foreground">
        <p>Jira: salt-okunur</p>
        <p>AI: yerel sezgisel motor</p>
      </div>
    </aside>
  );
}
