"use client";

import { useState } from "react";
import { Check, Copy, Eye, RotateCcw, ShieldOff, Users } from "lucide-react";
import { Badge } from "~/app/_components/UI/Badge";
import { Button } from "~/app/_components/UI/Button";
import { Card, CardFooter } from "~/app/_components/UI/Card";
import { USERS_PAGE_SIZE, type UserListItem } from "../provisioning/provision-schema";
import {
  formatPaginationRange,
  getInitials,
  getRoleMeta,
} from "./users-v2-constants";

interface UsersV2TableProps {
  users: UserListItem[];
  total: number;
  page: number;
  isFiltered: boolean;
  onPageChange: (nextPage: number) => void;
  onSelectUser: (user: UserListItem) => void;
  onRequestDeactivate: (user: UserListItem) => void;
  onResetFilters: () => void;
}

function CopyableNationalId({ nationalId }: { nationalId: string }) {
  const [copied, setCopied] = useState(false);

  const handleCopy = (e: React.MouseEvent) => {
    e.stopPropagation();
    void navigator.clipboard?.writeText(nationalId);
    setCopied(true);
    window.setTimeout(() => setCopied(false), 1600);
  };

  return (
    <button
      type="button"
      onClick={handleCopy}
      title="نسخ الرقم القومي"
      className="group/copy inline-flex cursor-pointer items-center gap-1.5 rounded-lg px-2 py-1 font-mono text-xs font-medium text-muted tabular-nums transition-colors hover:bg-bg-2 hover:text-text"
      dir="ltr"
    >
      <span>{nationalId}</span>
      {copied ? (
        <Check className="h-3.5 w-3.5 text-teal" />
      ) : (
        <Copy className="h-3 w-3 opacity-0 transition-opacity group-hover/copy:opacity-100" />
      )}
    </button>
  );
}

export function UsersV2Table({
  users,
  total,
  page,
  isFiltered,
  onPageChange,
  onSelectUser,
  onRequestDeactivate,
  onResetFilters,
}: UsersV2TableProps) {
  const totalPages = Math.max(1, Math.ceil(total / USERS_PAGE_SIZE));
  const { start, end } = formatPaginationRange(page, USERS_PAGE_SIZE, total);

  if (users.length === 0) {
    return (
      <Card className="p-10 text-center">
        <div className="mx-auto mb-3 flex h-12 w-12 items-center justify-center rounded-2xl bg-blue-light text-blue">
          <Users className="h-6 w-6" />
        </div>
        <h3 className="text-sm font-bold text-text">
          {isFiltered ? "لا توجد نتائج مطابقة للفلاتر الحالية" : "لا يوجد مستخدمون مسجلون بعد"}
        </h3>
        <p className="mt-1 text-xs text-muted">
          {isFiltered
            ? "جرب تعديل كلمات البحث أو إعادة تعيين فلاتر الصلاحية والحالة."
            : "ابدأ بدعوة أول مستخدم أو استيراد قائمة مزارعين عبر CSV."}
        </p>
        {isFiltered && (
          <div className="mt-4">
            <Button
              size="sm"
              variant="secondary"
              icon={<RotateCcw className="h-3.5 w-3.5" />}
              onClick={onResetFilters}
            >
              إعادة تعيين الفلاتر
            </Button>
          </div>
        )}
      </Card>
    );
  }

  return (
    <div className="space-y-4">
      {/* Mobile Cards */}
      <div className="grid grid-cols-1 gap-3 sm:hidden">
        {users.map((user) => {
          const roleMeta = getRoleMeta(user.roleType);
          return (
            <Card
              key={user.userId}
              className="cursor-pointer p-4 transition-colors hover:border-blue/40"
              onClick={() => onSelectUser(user)}
            >
              <div className="flex items-start justify-between gap-3">
                <div className="flex min-w-0 items-center gap-3">
                  <div
                    className={`flex h-10 w-10 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ring-1 ${roleMeta.avatarClass}`}
                  >
                    {getInitials(user.fullName)}
                  </div>
                  <div className="min-w-0">
                    <div className="truncate text-sm font-bold text-text">
                      {user.fullName}
                    </div>
                    {user.email && (
                      <div
                        className="truncate text-xs text-light-text"
                        dir="ltr"
                      >
                        {user.email}
                      </div>
                    )}
                  </div>
                </div>
                <Badge variant={user.isActive ? "ok" : "danger"} dot>
                  {user.isActive ? "نشط" : "معطل"}
                </Badge>
              </div>

              <div className="mt-3 flex flex-wrap items-center justify-between gap-2 border-t border-border pt-3">
                <Badge variant={roleMeta.badgeVariant}>
                  {user.roleDisplayName ?? roleMeta.label}
                </Badge>
                <CopyableNationalId nationalId={user.nationalId} />
              </div>
            </Card>
          );
        })}
      </div>

      {/* Desktop Table */}
      <Card className="hidden overflow-hidden sm:block">
        <div className="w-full overflow-x-auto">
          <table className="w-full min-w-175 text-right align-middle text-sm">
            <thead>
              <tr className="border-b border-border bg-bg/80 text-xs font-bold text-muted">
                <th className="px-4 py-3.5">المستخدم</th>
                <th className="px-4 py-3.5">الرقم القومي</th>
                <th className="px-4 py-3.5">الصلاحية</th>
                <th className="px-4 py-3.5">المزرعة المرتبطة</th>
                <th className="px-4 py-3.5">الحالة</th>
                <th className="w-36 px-4 py-3.5 text-left">إجراءات</th>
              </tr>
            </thead>
            <tbody className="divide-y divide-border bg-white">
              {users.map((user) => {
                const roleMeta = getRoleMeta(user.roleType);
                return (
                  <tr
                    key={user.userId}
                    onClick={() => onSelectUser(user)}
                    className="group cursor-pointer transition-colors hover:bg-blue-light/35"
                  >
                    <td className="px-4 py-3.5">
                      <div className="flex items-center gap-3">
                        <div
                          className={`flex h-9 w-9 shrink-0 items-center justify-center rounded-full text-xs font-extrabold ring-1 ${roleMeta.avatarClass}`}
                        >
                          {getInitials(user.fullName)}
                        </div>
                        <div className="min-w-0">
                          <div className="truncate font-bold text-text">
                            {user.fullName}
                          </div>
                          {user.email && (
                            <div
                              className="truncate text-xs text-light-text"
                              dir="ltr"
                            >
                              {user.email}
                            </div>
                          )}
                        </div>
                      </div>
                    </td>

                    <td className="px-4 py-3.5">
                      <CopyableNationalId nationalId={user.nationalId} />
                    </td>

                    <td className="px-4 py-3.5">
                      <Badge variant={roleMeta.badgeVariant}>
                        {user.roleDisplayName ?? roleMeta.label}
                      </Badge>
                    </td>

                    <td className="px-4 py-3.5 text-xs font-semibold text-muted">
                      {user.farmName ? (
                        <span className="inline-flex items-center gap-1.5 rounded-md bg-teal-light px-2 py-1 text-teal">
                          {user.farmName}
                        </span>
                      ) : (
                        <span className="text-light-text">—</span>
                      )}
                    </td>

                    <td className="px-4 py-3.5">
                      <Badge variant={user.isActive ? "ok" : "danger"} dot>
                        {user.isActive ? "نشط" : "معطل"}
                      </Badge>
                    </td>

                    <td
                      className="px-4 py-3.5 text-left"
                      onClick={(e) => e.stopPropagation()}
                    >
                      <div className="inline-flex items-center justify-end gap-1.5">
                        <button
                          type="button"
                          onClick={() => onSelectUser(user)}
                          title="فحص الملف وسجل التدقيق"
                          aria-label={`فحص ${user.fullName}`}
                          className="inline-flex h-8 cursor-pointer items-center gap-1 rounded-lg border border-border-card bg-white px-2.5 text-xs font-semibold text-text transition-colors hover:border-blue hover:text-blue"
                        >
                          <Eye className="h-3.5 w-3.5" />
                          <span>فحص</span>
                        </button>
                        {user.isActive && (
                          <button
                            type="button"
                            onClick={() => onRequestDeactivate(user)}
                            title="تعطيل الحساب"
                            aria-label={`تعطيل ${user.fullName}`}
                            className="inline-flex h-8 w-8 cursor-pointer items-center justify-center rounded-lg border border-transparent text-light-text transition-colors hover:border-red-200 hover:bg-danger-bg hover:text-danger"
                          >
                            <ShieldOff className="h-3.5 w-3.5" />
                          </button>
                        )}
                      </div>
                    </td>
                  </tr>
                );
              })}
            </tbody>
          </table>
        </div>

        {total > 0 && (
          <CardFooter className="flex items-center justify-between border-t border-border bg-bg/50 px-4 py-3">
            <span className="text-xs font-semibold text-muted tabular-nums">
              عرض {start}–{end} من أصل {total} مستخدم
            </span>
            <div className="flex items-center gap-2">
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onPageChange(Math.max(1, page - 1))}
                disabled={page <= 1}
              >
                السابق
              </Button>
              <span className="px-2 text-xs font-bold text-text tabular-nums">
                {page} / {totalPages}
              </span>
              <Button
                size="sm"
                variant="secondary"
                onClick={() => onPageChange(Math.min(totalPages, page + 1))}
                disabled={page >= totalPages}
              >
                التالي
              </Button>
            </div>
          </CardFooter>
        )}
      </Card>
    </div>
  );
}
