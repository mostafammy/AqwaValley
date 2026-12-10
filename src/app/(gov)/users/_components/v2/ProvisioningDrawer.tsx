"use client";

import { useState, type FormEvent } from "react";
import { CheckCircle2, ShieldCheck, AlertCircle } from "lucide-react";
import { Button } from "~/app/_components/UI/Button";
import { api } from "~/trpc/react";
import {
  isRoleType,
  PROVISION_STATUS_FEEDBACK,
  provisionInputSchema,
  ROLE_OPTIONS,
  sanitizeProvisionPayload,
  type ProvisionInput,
} from "../provisioning/provision-schema";
import { CsvDropzoneStudio } from "./CsvDropzoneStudio";
import { UsersV2SlideOver } from "./UsersV2SlideOver";
import { getRoleMeta, type ProvisionDrawerMode } from "./users-v2-constants";

interface ProvisioningDrawerProps {
  isOpen: boolean;
  mode: ProvisionDrawerMode;
  onModeChange: (mode: ProvisionDrawerMode) => void;
  onClose: () => void;
}

const INITIAL_FORM_STATE: ProvisionInput = {
  fullName: "",
  nationalId: "",
  email: "",
  roleType: "farmer",
  phone: "",
  districtId: "",
  farmId: "",
};

const FIELD_ERROR_ARABIC: Record<keyof ProvisionInput, string> = {
  fullName: "يرجى إدخال الاسم الكامل (حرفين على الأقل).",
  nationalId: "الرقم القومي يجب أن يتكون من 8 إلى 20 رقماً.",
  email: "يرجى إدخال بريد إلكتروني صحيح.",
  roleType: "يرجى اختيار صلاحية صالحة.",
  phone: "رقم الهاتف غير صالح.",
  districtId: "معرف المنطقة غير صالح.",
  farmId: "معرف المزرعة غير صالح.",
};

export function ProvisioningDrawer({
  isOpen,
  mode,
  onModeChange,
  onClose,
}: ProvisioningDrawerProps) {
  const ctx = api.useUtils();
  const createMutation = api.users.createAndInvite.useMutation({
    onSuccess: () => {
      void ctx.users.listAll.invalidate();
      void ctx.users.listInvitations.invalidate();
    },
  });

  const [formData, setFormData] = useState<ProvisionInput>(INITIAL_FORM_STATE);
  const [fieldErrors, setFieldErrors] = useState<
    Partial<Record<keyof ProvisionInput, string>>
  >({});
  const [feedback, setFeedback] = useState<{
    type: "success" | "error";
    msg: string;
  } | null>(null);

  const selectedRoleMeta = getRoleMeta(formData.roleType);

  const handleSubmit = async (e: FormEvent) => {
    e.preventDefault();
    setFeedback(null);
    setFieldErrors({});

    const payload = sanitizeProvisionPayload(formData);
    const parsed = provisionInputSchema.safeParse(payload);

    if (!parsed.success) {
      const flattened = parsed.error.flatten().fieldErrors;
      const nextErrors: Partial<Record<keyof ProvisionInput, string>> = {};
      for (const key of Object.keys(flattened) as Array<keyof ProvisionInput>) {
        if (flattened[key]?.length) {
          nextErrors[key] = FIELD_ERROR_ARABIC[key];
        }
      }
      setFieldErrors(nextErrors);
      setFeedback({
        type: "error",
        msg: "يرجى مراجعة الحقول المحددة باللون الأحمر.",
      });
      return;
    }

    try {
      const res = await createMutation.mutateAsync(parsed.data);
      const statusCfg = PROVISION_STATUS_FEEDBACK[res.status];

      setFeedback({
        type: statusCfg.type,
        msg: statusCfg.getMessage(parsed.data.email),
      });

      if (statusCfg.resetForm) {
        setFormData((prev) => ({
          ...INITIAL_FORM_STATE,
          roleType: prev.roleType,
        }));
      }
    } catch (err) {
      const msg = err instanceof Error ? err.message : String(err);
      setFeedback({
        type: "error",
        msg: msg || "تعذر إنشاء الحساب وإرسال الدعوة.",
      });
    }
  };

  return (
    <UsersV2SlideOver
      isOpen={isOpen}
      onClose={onClose}
      title="إضافة وتفعيل الهويات"
      subtitle="إنشاء حسابات جديدة وإرسال روابط تفعيل مشفرة"
    >
      <div className="space-y-6">
        <div className="grid grid-cols-2 rounded-xl border border-border-card bg-bg p-1">
          <button
            type="button"
            onClick={() => onModeChange("single")}
            className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition-colors ${
              mode === "single"
                ? "bg-white text-text shadow-2xs ring-1 ring-black/5"
                : "text-muted hover:text-text"
            }`}
          >
            دعوة فردية
          </button>
          <button
            type="button"
            onClick={() => onModeChange("bulk")}
            className={`cursor-pointer rounded-lg py-2 text-xs font-bold transition-colors ${
              mode === "bulk"
                ? "bg-white text-text shadow-2xs ring-1 ring-black/5"
                : "text-muted hover:text-text"
            }`}
          >
            استيراد جماعي (CSV)
          </button>
        </div>

        {mode === "bulk" ? (
          <CsvDropzoneStudio />
        ) : (
          <form onSubmit={handleSubmit} noValidate className="space-y-5">
            <div className="grid grid-cols-1 gap-4 sm:grid-cols-2">
              <div className="sm:col-span-2">
                <label
                  htmlFor="v2-full-name"
                  className="block text-xs font-bold text-text"
                >
                  الاسم الكامل
                </label>
                <input
                  id="v2-full-name"
                  required
                  value={formData.fullName}
                  onChange={(e) =>
                    setFormData({ ...formData, fullName: e.target.value })
                  }
                  placeholder="مثال: أحمد محمود حسن"
                  className="mt-1.5 w-full rounded-xl border border-border-card bg-white px-3.5 py-2.5 text-sm text-text focus:border-blue focus:ring-2 focus:ring-blue/15 focus:outline-none"
                />
                {fieldErrors.fullName && (
                  <p className="mt-1 text-xs font-semibold text-danger">
                    {fieldErrors.fullName}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="v2-national-id"
                  className="block text-xs font-bold text-text"
                >
                  الرقم القومي
                </label>
                <input
                  id="v2-national-id"
                  required
                  dir="ltr"
                  inputMode="numeric"
                  value={formData.nationalId}
                  onChange={(e) =>
                    setFormData({ ...formData, nationalId: e.target.value })
                  }
                  placeholder="29501011234567"
                  className="mt-1.5 w-full rounded-xl border border-border-card bg-white px-3.5 py-2.5 font-mono text-sm text-text tabular-nums focus:border-blue focus:ring-2 focus:ring-blue/15 focus:outline-none"
                />
                {fieldErrors.nationalId && (
                  <p className="mt-1 text-xs font-semibold text-danger">
                    {fieldErrors.nationalId}
                  </p>
                )}
              </div>

              <div>
                <label
                  htmlFor="v2-phone"
                  className="block text-xs font-bold text-text"
                >
                  رقم الهاتف (اختياري)
                </label>
                <input
                  id="v2-phone"
                  dir="ltr"
                  inputMode="tel"
                  value={formData.phone ?? ""}
                  onChange={(e) =>
                    setFormData({ ...formData, phone: e.target.value })
                  }
                  placeholder="01012345678"
                  className="mt-1.5 w-full rounded-xl border border-border-card bg-white px-3.5 py-2.5 font-mono text-sm text-text tabular-nums focus:border-blue focus:ring-2 focus:ring-blue/15 focus:outline-none"
                />
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="v2-email"
                  className="block text-xs font-bold text-text"
                >
                  البريد الإلكتروني
                </label>
                <input
                  id="v2-email"
                  type="email"
                  required
                  dir="ltr"
                  value={formData.email}
                  onChange={(e) =>
                    setFormData({ ...formData, email: e.target.value })
                  }
                  placeholder="user@aqwavalley.example"
                  className="mt-1.5 w-full rounded-xl border border-border-card bg-white px-3.5 py-2.5 font-mono text-sm text-text focus:border-blue focus:ring-2 focus:ring-blue/15 focus:outline-none"
                />
                {fieldErrors.email && (
                  <p className="mt-1 text-xs font-semibold text-danger">
                    {fieldErrors.email}
                  </p>
                )}
              </div>

              <div className="sm:col-span-2">
                <label
                  htmlFor="v2-role"
                  className="block text-xs font-bold text-text"
                >
                  صلاحية النظام
                </label>
                <select
                  id="v2-role"
                  value={formData.roleType}
                  onChange={(e) => {
                    if (isRoleType(e.target.value)) {
                      setFormData({ ...formData, roleType: e.target.value });
                    }
                  }}
                  className="mt-1.5 w-full rounded-xl border border-border-card bg-white px-3.5 py-2.5 text-sm font-semibold text-text focus:border-blue focus:ring-2 focus:ring-blue/15 focus:outline-none"
                >
                  {ROLE_OPTIONS.map((opt) => (
                    <option key={opt.value} value={opt.value}>
                      {opt.label}
                    </option>
                  ))}
                </select>
              </div>
            </div>

            {/* Live Role Capability Preview */}
            <div className="rounded-2xl border border-blue/15 bg-blue-light/60 p-4">
              <div className="flex items-center justify-between gap-2">
                <div className="flex items-center gap-2 text-xs font-extrabold text-navy">
                  <ShieldCheck className="h-4 w-4 text-blue" />
                  <span>نطاق الصلاحيات الممنوحة: {selectedRoleMeta.label}</span>
                </div>
                <span className="rounded-full bg-white px-2.5 py-0.5 text-[11px] font-bold text-blue ring-1 ring-blue/15">
                  {selectedRoleMeta.portal}
                </span>
              </div>
              <p className="mt-1.5 text-xs leading-relaxed text-muted">
                {selectedRoleMeta.capabilities}
              </p>
            </div>

            {feedback && (
              <div
                role="status"
                className={`flex items-center gap-2.5 rounded-xl p-3.5 text-xs font-bold ${
                  feedback.type === "error"
                    ? "border border-red-200 bg-danger-bg text-danger-text"
                    : "border border-emerald-200 bg-ok-bg text-ok-text"
                }`}
              >
                {feedback.type === "error" ? (
                  <AlertCircle className="h-4 w-4 shrink-0" />
                ) : (
                  <CheckCircle2 className="h-4 w-4 shrink-0" />
                )}
                <span>{feedback.msg}</span>
              </div>
            )}

            <div className="flex items-center justify-end gap-2.5 pt-2">
              <Button type="button" variant="secondary" onClick={onClose}>
                إغلاق
              </Button>
              <Button
                type="submit"
                disabled={createMutation.isPending}
                loading={createMutation.isPending}
              >
                {createMutation.isPending
                  ? "جاري الإرسال..."
                  : "إنشاء وإرسال الدعوة"}
              </Button>
            </div>
          </form>
        )}
      </div>
    </UsersV2SlideOver>
  );
}
