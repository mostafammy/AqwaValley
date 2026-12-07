"use client";

import { FileText, X } from "lucide-react";
import { Badge } from "~/app/_components/UI/Badge";
import { Button } from "~/app/_components/UI/Button";
import type { UserListItem } from "../provisioning/provision-schema";
import { SpringModal } from "../users-motion-components";

export function UserDetailModal({
  user,
  isDeactivating,
  onClose,
  onRequestDeactivate,
}: {
  user: UserListItem | null;
  isDeactivating: boolean;
  onClose: () => void;
  onRequestDeactivate: (user: UserListItem) => void;
}) {
  return (
    <SpringModal isOpen={!!user} onClose={onClose} size="lg">
      {user ? (
        <div className="flex max-h-[90dvh] w-full flex-col overflow-hidden bg-white sm:rounded-panal">
          <div className="flex items-center justify-between gap-2 border-b border-slate-100 px-4 py-4 sm:px-6">
            <div className="flex min-w-0 items-center gap-2">
              <div className="rounded-lg bg-blue-50 p-1">
                <FileText className="h-4 w-4 text-blue-600" />
              </div>
              <span className="truncate text-sm font-bold text-slate-800 sm:text-base">
                بيانات المستخدم التفصيلية
              </span>
              <Badge
                variant={user.isActive ? "ok" : "danger"}
                dot
                className="hidden sm:inline-flex"
              >
                {user.isActive ? "نشط" : "معطل"}
              </Badge>
            </div>
            <button
              onClick={onClose}
              aria-label="إغلاق"
              className="flex h-9 w-9 shrink-0 items-center justify-center rounded-full bg-slate-100 text-slate-500 transition-colors hover:bg-slate-200 active:bg-slate-300 sm:h-8 sm:w-8"
            >
              <X className="h-4 w-4" />
            </button>
          </div>

          <div className="flex-1 space-y-5 overflow-y-auto p-4 sm:p-6">
            <div className="grid grid-cols-1 gap-3 sm:grid-cols-2">
              {[
                { label: "الاسم الكامل", value: user.fullName },
                { label: "الرقم القومي", value: user.nationalId },
                {
                  label: "البريد الإلكتروني",
                  value: user.email ?? "غير متوفر",
                },
                {
                  label: "رقم الهاتف",
                  value: user.phoneNumber ?? "غير متوفر",
                },
                {
                  label: "الصلاحية",
                  value: user.roleDisplayName ?? user.roleType ?? "—",
                },
              ].map((item) => (
                <div
                  key={item.label}
                  className="rounded-xl border border-slate-100 bg-slate-50/50 p-3.5"
                >
                  <div className="mb-1 text-[10px] font-extrabold tracking-wider text-slate-400 uppercase">
                    {item.label}
                  </div>
                  <div className="text-sm font-bold break-words text-slate-800">
                    {item.value}
                  </div>
                </div>
              ))}
            </div>

            {(user.roleType === "farmer" || user.roleType === "farm_owner") &&
              user.farmId && (
                <div className="rounded-xl border border-slate-100 bg-white shadow-sm">
                  <div className="border-b border-slate-100 px-4 py-3">
                    <span className="text-sm font-bold text-slate-800">
                      بيانات المزرعة المرتبطة
                    </span>
                  </div>
                  <div className="space-y-3 p-4">
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-sm font-semibold text-slate-500">
                        اسم المزرعة
                      </span>
                      <span className="text-sm font-bold text-slate-800">
                        {user.farmName}
                      </span>
                    </div>
                    <div className="flex items-center justify-between border-b border-slate-100 pb-2">
                      <span className="text-sm font-semibold text-slate-500">
                        المساحة
                      </span>
                      <span className="text-sm font-bold text-slate-800">
                        {user.farmArea} فدان
                      </span>
                    </div>
                    <div className="flex items-center justify-between">
                      <span className="text-sm font-semibold text-slate-500">
                        الحصة السنوية
                      </span>
                      <span className="text-sm font-bold text-blue-600">
                        {user.farmQuota != null
                          ? Number(user.farmQuota).toLocaleString()
                          : "غير متوفر"}{" "}
                        م³
                      </span>
                    </div>
                  </div>
                </div>
              )}
          </div>

          <div className="flex flex-col-reverse gap-3 border-t border-slate-100 bg-slate-50/50 p-4 sm:flex-row sm:items-center sm:justify-between sm:gap-3">
            <Button
              variant="secondary"
              onClick={onClose}
              className="w-full rounded-xl py-2.5 text-sm font-semibold sm:w-auto"
            >
              إغلاق
            </Button>
            {user.isActive ? (
              <Button
                variant="danger"
                onClick={() => onRequestDeactivate(user)}
                disabled={isDeactivating}
                className="w-full rounded-xl py-2.5 text-sm font-semibold sm:w-auto"
              >
                {isDeactivating ? "جاري..." : "تعطيل الحساب"}
              </Button>
            ) : (
              <Badge variant="danger" dot>
                الحساب معطل
              </Badge>
            )}
          </div>
        </div>
      ) : null}
    </SpringModal>
  );
}
