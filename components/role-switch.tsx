"use client";

import { UserCog, User } from "lucide-react";
import { useRole, type Role } from "./role-context";
import { cn } from "@/lib/utils";

export function RoleSwitch() {
  const { role, setRole } = useRole();

  const options: { value: Role; label: string; icon: typeof User }[] = [
    { value: "manager", label: "Yönetici", icon: UserCog },
    { value: "member", label: "Takım Üyesi", icon: User },
  ];

  return (
    <div className="inline-flex items-center rounded-lg border border-border bg-secondary p-0.5">
      {options.map((opt) => {
        const Icon = opt.icon;
        const active = role === opt.value;
        return (
          <button
            key={opt.value}
            onClick={() => setRole(opt.value)}
            className={cn(
              "inline-flex items-center gap-1.5 rounded-md px-3 py-1.5 text-xs font-medium transition-colors",
              active
                ? "bg-card text-foreground shadow-sm"
                : "text-muted-foreground hover:text-foreground"
            )}
          >
            <Icon className="h-3.5 w-3.5" />
            {opt.label}
          </button>
        );
      })}
    </div>
  );
}
