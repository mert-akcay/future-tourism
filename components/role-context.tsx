"use client";

import * as React from "react";

export type Role = "manager" | "member";

interface RoleContextValue {
  role: Role;
  setRole: (r: Role) => void;
}

const RoleContext = React.createContext<RoleContextValue | null>(null);

const STORAGE_KEY = "scrum-asistani-role";

export function RoleProvider({ children }: { children: React.ReactNode }) {
  const [role, setRoleState] = React.useState<Role>("manager");

  React.useEffect(() => {
    const saved = window.localStorage.getItem(STORAGE_KEY) as Role | null;
    if (saved === "manager" || saved === "member") {
      setRoleState(saved);
    }
  }, []);

  const setRole = React.useCallback((r: Role) => {
    setRoleState(r);
    window.localStorage.setItem(STORAGE_KEY, r);
  }, []);

  return (
    <RoleContext.Provider value={{ role, setRole }}>
      {children}
    </RoleContext.Provider>
  );
}

export function useRole(): RoleContextValue {
  const ctx = React.useContext(RoleContext);
  if (!ctx) throw new Error("useRole, RoleProvider içinde kullanılmalıdır.");
  return ctx;
}

export const ROLE_LABELS: Record<Role, string> = {
  manager: "Yönetici",
  member: "Takım Üyesi",
};
