"use client";

import { useState } from "react";
import {
  CheckCircle2,
  Droplets,
  History,
  KeyRound,
  Mail,
  Shield,
  ShieldOff,
  User as UserIcon,
} from "lucide-react";
import { Badge } from "~/app/_components/UI/Badge";
import { Button } from "~/app/_components/UI/Button";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { api } from "~/trpc/react";
import {
  isRoleType,
  ROLE_OPTIONS,
  type ProvisionRoleType,
  type UserListItem,
} from "../provisioning/provision-schema";
import { UsersV2SlideOver } from "./UsersV2SlideOver";
import {
  AUDIT_EVENT_META,
  getInitials,
  getRoleMeta,
} from "./users-v2-constants";

type InspectorTab = "profile" | "security" | "audit";

interface UserInspectorDrawerProps {
  user: UserListItem | null;
  isDeactivating: boolean;
  onClose: () => void;
  onRequestDeactivate: (user: UserListItem) => void;
}

export function UserInspectorDrawer({
  user,
  isDeactivating,
  onClose,
  onRequestDeactivate,
}: UserInspectorDrawerProps) {
  const ctx = api.useUtils();
  const [activeTab, setActiveTab] = useState<InspectorTab>("profile");
  const [actionMsg, setActionMsg] = useState<string | null>(null);
  const [selectedNewRole, setSelectedNewRole] =
    useState<ProvisionRoleType>("auditor");

  const rolesQuery = api.users.getRoles.useQuery(
    { userId: user?.userId ?? "" },
    { enabled: Boolean(user) && activeTab === "security" },
  );

  const auditQuery = api.users.getAuditLog.useQuery(
    { userId: user?.userId ?? "", page: 1, pageSize: 15 },
    { enabled: Boolean(user) && activeTab === "audit" },
  );

  const resetPwdMut = api.users.triggerPasswordReset.useMutation({
    onSuccess: () => {
      setActionMsg("تم إرسال رابط إعادة تعيين كلمة المرور إلى بريد المستخدم.");
      void ctx.users.getAuditLog.invalidate();
    },
  });

  const resendInviteMut = api.users.resendInvitation.useMutation({
    onSuccess: () => {
      setActionMsg("تمت إعادة إرسال دعوة التفعيل بنجاح.");
      void ctx.users.listInvitations.invalidate();
    },
  });

  const assignRoleMut = api.users.assignRole.useMutation({
    onSuccess: () => {
      setActionMsg("تم تحديث الصلاحية بنجاح.");
      void ctx.users.getRoles.invalidate();
      void ctx.users.listAll.invalidate();
      void ctx.users.getAuditLog.invalidate();
    },
  });

  const revokeRoleMut = api.users.revokeRole.useMutation({
    onSuccess: () => {
      setActionMsg("تم سحب الصلاحية بنجاح.");
      void ctx.users.getRoles.invalidate();
      void ctx.users.listAll.invalidate();
      void ctx.users.getAuditLog.invalidate();
    },
  });

  const roleMeta = getRoleMeta(user?.roleType);

  const handleClose = () => {
    setActionMsg(null);
    setActiveTab("profile");
    onClose();
  };

  return (
    <UsersV2SlideOver
      isOpen={Boolean(user)}
      onClose={handleClose}
      title={user?.fullName ?? "ملف المستخدم"}
      subtitle={user?.email ?? user?.nationalId}
      headerBadge={
        user ? (
          <Badge variant={user.isActive ? "ok" : "danger"} dot>
            {user.isActive ? "نشط" : "معطل"}
          </Badge>
        ) : null
      }
      footer={
        user ? (
          <div className="flex flex-wrap items-center justify-between gap-2">
            <Button variant="secondary" size="sm" onClick={handleClose}>
              إغلاق
            </Button>
            {user.isActive ? (
              <Button
                variant="danger"
                size="sm"
                disabled={isDeactivating}
                icon={<ShieldOff className="h-3.5 w-3.5" />}
                onClick={() => onRequestDeactivate(user)}
              >
                {isDeactivating ? "جاري التعطيل..." : "تعطيل الحساب"}
              </Button>
            ) : (
              <Badge variant="danger" dot>
                الحساب معطل حالياً
              </Badge>
            )}
          </div>
        ) : null
      }
    >
      {user ? (
        <div className="space-y-5">
          {/* Identity Summary Header */}
          <div className="flex items-center gap-3.5 rounded-2xl border border-border-card bg-bg/50 p-4">
            <div
              className={`flex h-12 w-12 shrink-0 items-center justify-center rounded-full text-sm font-extrabold ring-1 ${roleMeta.avatarClass}`}
            >
              {getInitials(user.fullName)}
            </div>
            <div className="min-w-0 flex-1">
              <div className="flex flex-wrap items-center gap-2">
                <span className="truncate text-sm font-extrabold text-text">
                  {user.fullName}
                </span>
                <Badge variant={roleMeta.badgeVariant}>
                  {user.roleDisplayName ?? roleMeta.label}
                </Badge>
              </div>
              <div className="mt-1 flex flex-wrap items-center gap-3 text-xs text-muted">
                <span className="font-mono tabular-nums" dir="ltr">
                  ID: {user.nationalId}
                </span>
                {user.phoneNumber && (
                  <span className="font-mono tabular-nums" dir="ltr">
                    {user.phoneNumber}
                  </span>
                )}
              </div>
            </div>
          </div>

          {/* Inspector Tabs */}
          <div className="grid grid-cols-3 rounded-xl border border-border-card bg-bg p-1">
            {(
              [
                { id: "profile", label: "الملف والمزرعة", Icon: UserIcon },
                { id: "security", label: "الأمان والصلاحيات", Icon: Shield },
                { id: "audit", label: "سجل التدقيق", Icon: History },
              ] as const
            ).map(({ id, label, Icon }) => (
              <button
                key={id}
                type="button"
                onClick={() => {
                  setActionMsg(null);
                  setActiveTab(id);
                }}
                className={`flex cursor-pointer items-center justify-center gap-1.5 rounded-lg py-2 text-xs font-bold transition-colors ${
                  activeTab === id
                    ? "bg-white text-text shadow-2xs ring-1 ring-black/5"
                    : "text-muted hover:text-text"
                }`}
              >
                <Icon className="h-3.5 w-3.5" />
                <span>{label}</span>
              </button>
            ))}
          </div>

          {actionMsg && (
            <div className="flex items-center gap-2 rounded-xl border border-emerald-200 bg-ok-bg px-3.5 py-2.5 text-xs font-bold text-ok-text">
              <CheckCircle2 className="h-4 w-4 shrink-0" />
              <span>{actionMsg}</span>
            </div>
          )}

          {/* TAB 1: Profile & Farm */}
          {activeTab === "profile" && (
            <div className="space-y-4">
              <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
                {[
                  { label: "الاسم الكامل", value: user.fullName, ltr: false },
                  { label: "الرقم القومي", value: user.nationalId, ltr: true },
                  {
                    label: "البريد الإلكتروني",
                    value: user.email ?? "غير متوفر",
                    ltr: true,
                  },
                  {
                    label: "رقم الهاتف",
                    value: user.phoneNumber ?? "غير متوفر",
                    ltr: true,
                  },
                ].map((item) => (
                  <div
                    key={item.label}
                    className="rounded-xl border border-border-card bg-bg/40 p-3.5"
                  >
                    <div className="text-[10px] font-extrabold tracking-wider text-light-text uppercase">
                      {item.label}
                    </div>
                    <div
                      dir={item.ltr ? "ltr" : "rtl"}
                      className={`mt-1 text-sm font-bold break-words text-text ${
                        item.ltr ? "text-right font-mono tabular-nums" : ""
                      }`}
                    >
                      {item.value}
                    </div>
                  </div>
                ))}
              </div>

              {(user.roleType === "farmer" || user.roleType === "farm_owner") &&
                user.farmId && (
                  <div className="rounded-2xl border border-teal/20 bg-teal-light/40 p-4">
                    <div className="mb-3 flex items-center gap-2 text-xs font-extrabold text-teal">
                      <Droplets className="h-4 w-4" />
                      <span>بيانات المزرعة والحصة المائية المرتبطة</span>
                    </div>
                    <div className="grid grid-cols-3 gap-2.5">
                      <div className="rounded-xl bg-white p-3 ring-1 ring-black/5">
                        <div className="text-[10px] font-bold text-light-text">
                          المزرعة
                        </div>
                        <div className="mt-1 truncate text-xs font-extrabold text-text">
                          {user.farmName ?? "—"}
                        </div>
                      </div>
                      <div className="rounded-xl bg-white p-3 ring-1 ring-black/5">
                        <div className="text-[10px] font-bold text-light-text">
                          المساحة
                        </div>
                        <div className="mt-1 text-xs font-extrabold text-text tabular-nums">
                          {user.farmArea ?? "—"} فدان
                        </div>
                      </div>
                      <div className="rounded-xl bg-white p-3 ring-1 ring-black/5">
                        <div className="text-[10px] font-bold text-light-text">
                          الحصة السنوية
                        </div>
                        <div className="mt-1 text-xs font-extrabold text-blue tabular-nums">
                          {user.farmQuota != null
                            ? `${Number(user.farmQuota).toLocaleString("ar-EG")} م³`
                            : "—"}
                        </div>
                      </div>
                    </div>
                  </div>
                )}
            </div>
          )}

          {/* TAB 2: Security & Roles */}
          {activeTab === "security" && (
            <div className="space-y-5">
              <div className="space-y-2.5 rounded-2xl border border-border-card bg-white p-4">
                <h3 className="text-xs font-extrabold text-text">
                  إجراءات الأمان السريعة
                </h3>
                <div className="flex flex-wrap gap-2">
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={resetPwdMut.isPending}
                    icon={<KeyRound className="h-3.5 w-3.5" />}
                    onClick={() => resetPwdMut.mutate({ userId: user.userId })}
                  >
                    {resetPwdMut.isPending
                      ? "جاري الإرسال..."
                      : "إرسال رابط إعادة تعيين كلمة المرور"}
                  </Button>
                  <Button
                    size="sm"
                    variant="secondary"
                    disabled={resendInviteMut.isPending}
                    icon={<Mail className="h-3.5 w-3.5" />}
                    onClick={() =>
                      resendInviteMut.mutate({ userId: user.userId })
                    }
                  >
                    {resendInviteMut.isPending
                      ? "جاري الإرسال..."
                      : "إعادة إرسال دعوة التفعيل"}
                  </Button>
                </div>
              </div>

              <div className="space-y-3 rounded-2xl border border-border-card bg-white p-4">
                <h3 className="text-xs font-extrabold text-text">
                  الصلاحيات المعينة للحساب
                </h3>

                {rolesQuery.isLoading ? (
                  <Skeleton className="h-12 rounded-xl" />
                ) : (
                  <div className="flex flex-wrap gap-2">
                    {(rolesQuery.data ?? []).map((r) => {
                      const meta = getRoleMeta(r.roleType);
                      return (
                        <div
                          key={r.assignmentId}
                          className="inline-flex items-center gap-2 rounded-full border border-border-card bg-bg/60 px-3 py-1 text-xs font-bold text-text"
                        >
                          <span>{r.roleDisplayName ?? meta.label}</span>
                          <button
                            type="button"
                            disabled={revokeRoleMut.isPending}
                            onClick={() => {
                              if (isRoleType(r.roleType)) {
                                revokeRoleMut.mutate({
                                  userId: user.userId,
                                  roleType: r.roleType,
                                });
                              }
                            }}
                            title="سحب الصلاحية"
                            className="cursor-pointer text-light-text hover:text-danger"
                          >
                            ×
                          </button>
                        </div>
                      );
                    })}
                    {(rolesQuery.data ?? []).length === 0 && (
                      <span className="text-xs text-muted">
                        لا توجد صلاحيات مسجلة.
                      </span>
                    )}
                  </div>
                )}

                <div className="flex items-center gap-2 pt-2">
                  <select
                    aria-label="إضافة صلاحية جديدة"
                    value={selectedNewRole}
                    onChange={(e) => {
                      if (isRoleType(e.target.value)) {
                        setSelectedNewRole(e.target.value);
                      }
                    }}
                    className="flex-1 rounded-xl border border-border-card bg-white px-3 py-2 text-xs font-semibold text-text focus:border-blue focus:outline-none"
                  >
                    {ROLE_OPTIONS.map((opt) => (
                      <option key={opt.value} value={opt.value}>
                        {opt.label}
                      </option>
                    ))}
                  </select>
                  <Button
                    size="sm"
                    disabled={assignRoleMut.isPending}
                    onClick={() =>
                      assignRoleMut.mutate({
                        userId: user.userId,
                        roleType: selectedNewRole,
                      })
                    }
                  >
                    إسناد الصلاحية
                  </Button>
                </div>
              </div>
            </div>
          )}

          {/* TAB 3: Immutable Audit Log */}
          {activeTab === "audit" && (
            <div className="space-y-3">
              {auditQuery.isLoading ? (
                <div className="space-y-2.5">
                  {Array.from({ length: 4 }).map((_, i) => (
                    <Skeleton key={i} className="h-16 rounded-xl" />
                  ))}
                </div>
              ) : (auditQuery.data?.items ?? []).length === 0 ? (
                <div className="rounded-2xl border border-border-card bg-bg/40 p-8 text-center">
                  <History className="mx-auto mb-2 h-6 w-6 text-light-text" />
                  <p className="text-xs font-bold text-text">
                    لا توجد أحداث مسجلة في سجل التدقيق
                  </p>
                </div>
              ) : (
                <ol className="relative space-y-3 border-r-2 border-border-card pr-4">
                  {(auditQuery.data?.items ?? []).map((entry) => {
                    const meta = AUDIT_EVENT_META[entry.entityType] ?? {
                      label: entry.entityType,
                      tone: "info" as const,
                    };
                    const createdDate = new Date(entry.createdAt);
                    return (
                      <li
                        key={entry.id}
                        className="relative rounded-xl border border-border-card bg-white p-3.5"
                      >
                        <span className="absolute top-4 -right-[23px] h-3 w-3 rounded-full border-2 border-white bg-blue" />
                        <div className="flex items-center justify-between gap-2">
                          <Badge variant={meta.tone === "danger" ? "danger" : meta.tone === "warn" ? "warn" : meta.tone === "ok" ? "ok" : "info"}>
                            {meta.label}
                          </Badge>
                          <span className="text-[11px] font-medium text-light-text tabular-nums">
                            {createdDate.toLocaleString("ar-EG")}
                          </span>
                        </div>
                        <div className="mt-2 flex flex-wrap items-center justify-between gap-2 text-[11px] text-muted">
                          <span>بواسطة: {entry.actorId}</span>
                          {entry.ipAddress && (
                            <span className="font-mono" dir="ltr">
                              IP: {entry.ipAddress}
                            </span>
                          )}
                        </div>
                      </li>
                    );
                  })}
                </ol>
              )}
            </div>
          )}
        </div>
      ) : null}
    </UsersV2SlideOver>
  );
}
