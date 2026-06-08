"use client";

import { useRole, type Role } from "./role-context";

/**
 * Belirli bir rol için içeriği gösterir/gizler.
 * Örn. yalnızca Yönetici görsün: <RoleGate role="manager">...</RoleGate>
 */
export function RoleGate({
  role,
  children,
  fallback = null,
}: {
  role: Role;
  children: React.ReactNode;
  fallback?: React.ReactNode;
}) {
  const { role: current } = useRole();
  if (current !== role) return <>{fallback}</>;
  return <>{children}</>;
}
