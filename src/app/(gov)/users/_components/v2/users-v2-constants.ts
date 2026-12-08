import type { ProvisionRoleType, UserListItem } from "../provisioning/provision-schema";

export type DirectoryTab = "users" | "invitations";
export type StatusFilter = "all" | "active" | "inactive";
export type ProvisionDrawerMode = "single" | "bulk";

export interface RoleMeta {
  label: string;
  portal: string;
  capabilities: string;
  badgeVariant: "ok" | "warn" | "danger" | "info" | "gray" | "navy" | "gold";
  avatarClass: string;
}

export const ROLE_META: Record<ProvisionRoleType, RoleMeta> = {
  farmer: {
    label: "مزارع",
    portal: "بوابة المزرعة",
    capabilities: "متابعة الآبار الخاصة، جداول الري، واستهلاك الحصة المائية",
    badgeVariant: "ok",
    avatarClass: "bg-emerald-50 text-emerald-700 ring-emerald-200/70",
  },
  farm_owner: {
    label: "مالك مزرعة",
    portal: "بوابة المزرعة",
    capabilities: "إدارة المزرعة، متابعة الحصص السنوية، واعتماد تقارير الاستهلاك",
    badgeVariant: "ok",
    avatarClass: "bg-teal-50 text-teal-700 ring-teal-200/70",
  },
  auditor: {
    label: "مفتش / مدقق",
    portal: "البوابة الحكومية",
    capabilities: "مراجعة سجلات التدقيق، فحص التجاوزات، وتقارير الامتثال الميداني",
    badgeVariant: "gold",
    avatarClass: "bg-amber-50 text-amber-800 ring-amber-200/70",
  },
  district_manager: {
    label: "مدير منطقة",
    portal: "البوابة الحكومية",
    capabilities: "إدارة آبار المنطقة، توزيع الحصص، والاستجابة للتنبيهات الحرجة",
    badgeVariant: "info",
    avatarClass: "bg-sky-50 text-sky-700 ring-sky-200/70",
  },
  admin: {
    label: "مدير نظام",
    portal: "البوابة الحكومية",
    capabilities: "تحكم كامل في الهويات، الصلاحيات، إعدادات النظام، وسجلات التدقيق",
    badgeVariant: "navy",
    avatarClass: "bg-slate-100 text-slate-800 ring-slate-300/70",
  },
};

export const DEFAULT_ROLE_META: RoleMeta = {
  label: "مستخدم",
  portal: "بوابة النظام",
  capabilities: "صلاحيات قياسية",
  badgeVariant: "gray",
  avatarClass: "bg-slate-100 text-slate-700 ring-slate-200",
};

export function getRoleMeta(roleType: string | null | undefined): RoleMeta {
  if (!roleType) return DEFAULT_ROLE_META;
  return ROLE_META[roleType as ProvisionRoleType] ?? DEFAULT_ROLE_META;
}

export const INVITATION_STATUS_META: Record<
  string,
  { label: string; variant: "ok" | "warn" | "danger" | "gray" }
> = {
  pending: { label: "معلقة", variant: "warn" },
  accepted: { label: "مفعلة", variant: "ok" },
  expired: { label: "منتهية", variant: "gray" },
  revoked: { label: "ملغاة", variant: "danger" },
};

export const AUDIT_EVENT_META: Record<
  string,
  { label: string; tone: "ok" | "warn" | "danger" | "info" }
> = {
  user_provisioning: { label: "إنشاء الحساب وإرسال الدعوة", tone: "ok" },
  user_deactivation: { label: "تعطيل الحساب وسحب الجلسات", tone: "danger" },
  role_assignment: { label: "تعيين صلاحية", tone: "info" },
  role_revocation: { label: "سحب صلاحية", tone: "warn" },
  farm_assignment: { label: "ربط مزرعة بالحساب", tone: "info" },
  password_reset_trigger: { label: "إرسال رابط إعادة تعيين كلمة المرور", tone: "warn" },
  invitation_resent: { label: "إعادة إرسال دعوة التفعيل", tone: "info" },
};

export function getInitials(fullName: string): string {
  const parts = fullName.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "م";
  if (parts.length === 1) return parts[0]!.slice(0, 2);
  return `${parts[0]![0] ?? ""}${parts[parts.length - 1]![0] ?? ""}`;
}

export function filterUsers(
  users: UserListItem[],
  query: string,
  roleFilter: string,
  statusFilter: StatusFilter,
): UserListItem[] {
  const normalizedQuery = query.trim().toLowerCase();

  return users.filter((user) => {
    if (statusFilter === "active" && !user.isActive) return false;
    if (statusFilter === "inactive" && user.isActive) return false;
    if (roleFilter !== "all" && user.roleType !== roleFilter) return false;

    if (!normalizedQuery) return true;

    const haystack = [
      user.fullName,
      user.nationalId,
      user.email ?? "",
      user.phoneNumber ?? "",
      user.farmName ?? "",
    ]
      .join(" ")
      .toLowerCase();

    return haystack.includes(normalizedQuery);
  });
}

export function formatPaginationRange(
  page: number,
  pageSize: number,
  total: number,
): { start: number; end: number } {
  if (total === 0) return { start: 0, end: 0 };
  const start = (page - 1) * pageSize + 1;
  const end = Math.min(page * pageSize, total);
  return { start, end };
}

export function computeUserKpis(
  users: UserListItem[],
  totalUsers: number,
  pendingInvitesCount: number,
) {
  const activeInPage = users.filter((u) => u.isActive).length;
  const inactiveInPage = users.filter((u) => !u.isActive).length;
  const linkedFarmsInPage = users.filter((u) => Boolean(u.farmId)).length;
  const activeRatio =
    users.length > 0 ? Math.round((activeInPage / users.length) * 100) : 100;

  return {
    totalUsers,
    activeInPage,
    inactiveInPage,
    linkedFarmsInPage,
    activeRatio,
    pendingInvitesCount,
  };
}

export function generateSampleCsv(): string {
  return [
    "fullName,nationalId,email,roleType,phone",
    "أحمد محمود حسن,29501011234567,ahmed.hassan@aqwavalley.example,farmer,01012345678",
    "سارة إبراهيم علي,29205151234568,sara.ali@aqwavalley.example,auditor,01098765432",
    "خالد عبد الرحمن,28811201234569,khaled.admin@aqwavalley.example,district_manager,01122334455",
  ].join("\n");
}
