import type { UserRole } from "~/lib/types";

const ROLE_LABELS: Record<string, string> = {
  GOV_ADMIN: "مسؤول حكومي",
  SUPER_ADMIN: "مدير النظام",
  FARMER: "مزارع",
};

export function getRoleLabel(userRole: UserRole | (string & {})): string {
  return ROLE_LABELS[userRole] ?? userRole;
}

export function shouldShowSettingsAction(userRole: UserRole | (string & {})): boolean {
  return userRole !== "FARMER";
}
