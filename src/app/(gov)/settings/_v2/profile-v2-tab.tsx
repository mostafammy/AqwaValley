"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertCircle,
  BadgeCheck,
  CheckCircle2,
  Phone,
  RotateCcw,
  Save,
  Shield,
  User,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import { Button } from "~/app/_components/UI/Button";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { useAutoDismissTimer } from "~/lib/hooks";
import { PROFILE_FEEDBACK_MS } from "~/lib/settings-preferences";
import { cn } from "~/lib/utils";
import { api, type RouterInputs, type RouterOutputs } from "~/trpc/react";
import { V2SectionCard, V2SettingRow } from "./settings-v2-primitives";

interface FeedbackState {
  type: "success" | "error";
  msg: string;
}

type ProfileData = RouterOutputs["users"]["getProfile"];

function getMonogram(name: string): string {
  const parts = name.trim().split(/\s+/).filter(Boolean);
  if (parts.length === 0) return "م";
  if (parts.length === 1) return parts[0]?.[0] ?? "م";
  return `${parts[0]?.[0] ?? ""}.${parts[parts.length - 1]?.[0] ?? ""}`;
}

export function ProfileV2Tab({
  initialProfile,
}: {
  initialProfile?: ProfileData | null;
}) {
  const utils = api.useUtils();
  const {
    data: profile,
    isLoading,
    error,
  } = api.users.getProfile.useQuery(undefined, {
    initialData: initialProfile ?? undefined,
    refetchOnMount: initialProfile ? false : true,
  });
  const [fullName, setFullName] = useState(initialProfile?.fullName ?? "");
  const [phone, setPhone] = useState(initialProfile?.phoneNumber ?? "");
  const [feedback, setFeedback] = useState<FeedbackState | null>(null);
  const [isPristine, setIsPristine] = useState(true);
  const { schedule } = useAutoDismissTimer();

  useEffect(() => {
    if (profile && isPristine) {
      setFullName(profile.fullName ?? "");
      setPhone(profile.phoneNumber ?? "");
    }
  }, [profile, isPristine]);

  const updateMutation = api.users.updateProfile.useMutation({
    onSuccess: async () => {
      await utils.users.getProfile.invalidate();
      setFeedback({ type: "success", msg: "تم تحديث ملفك الشخصي بنجاح" });
      setIsPristine(true);
      schedule(() => setFeedback(null), PROFILE_FEEDBACK_MS);
    },
    onError: (err) => {
      setFeedback({
        type: "error",
        msg: err.message || "فشل تحديث الملف الشخصي",
      });
    },
  });

  const isDirty = useMemo(() => {
    if (!profile || isPristine) return false;
    return (
      fullName.trim() !== (profile.fullName ?? "").trim() ||
      phone.trim() !== (profile.phoneNumber ?? "").trim()
    );
  }, [profile, isPristine, fullName, phone]);

  const nameError =
    !isPristine && fullName.trim().length > 0 && fullName.trim().length < 2
      ? "يجب أن لا يقل الاسم عن حرفين"
      : null;

  const handleDiscard = () => {
    if (!profile) return;
    setFullName(profile.fullName ?? "");
    setPhone(profile.phoneNumber ?? "");
    setIsPristine(true);
    setFeedback(null);
  };

  const handleSave = () => {
    if (nameError) return;
    setFeedback(null);
    const payload: RouterInputs["users"]["updateProfile"] = {
      fullName: fullName.trim() || undefined,
      phone: phone.trim() || undefined,
    };
    updateMutation.mutate(payload);
  };

  const monogram = getMonogram((fullName || profile?.fullName) ?? "مستخدم");
  const lastUpdatedText = profile?.updatedAt
    ? new Date(profile.updatedAt).toLocaleDateString("ar-EG", {
        year: "numeric",
        month: "short",
        day: "numeric",
      })
    : "غير متوفر";

  return (
    <div className="space-y-5">
      <V2SectionCard
        icon={User}
        title="هوية المشغّل والملف الشخصي"
        subtitle="بيانات الحساب المرتبطة ببوابة الوادي الجديد"
      >
        {isLoading ? (
          <div className="space-y-4 py-2">
            <Skeleton className="h-16 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
            <Skeleton className="h-14 rounded-xl" />
          </div>
        ) : error ? (
          <div className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50 p-4">
            <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
            <div>
              <p className="text-sm font-bold text-red-900">
                خطأ في تحميل الملف الشخصي
              </p>
              <p className="mt-0.5 text-xs font-medium text-red-700">
                يرجى محاولة إعادة تحميل الصفحة
              </p>
            </div>
          </div>
        ) : (
          <>
            <div className="flex flex-wrap items-center justify-between gap-4 pb-5">
              <div className="flex items-center gap-3.5">
                <div className="flex h-14 w-14 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-navy)] text-lg font-black text-white shadow-sm">
                  {monogram}
                </div>
                <div>
                  <div className="flex items-center gap-2">
                    <span className="text-base font-extrabold text-slate-900">
                      {fullName.trim() || "مشغل النظام"}
                    </span>
                    <span className="inline-flex items-center gap-1 rounded-full bg-emerald-50 px-2.5 py-0.5 text-[11px] font-bold text-emerald-800">
                      <BadgeCheck className="h-3.5 w-3.5 text-emerald-600" />
                      حساب موثّق
                    </span>
                  </div>
                  <p className="mt-0.5 text-xs font-medium text-slate-600">
                    إدارة الموارد المائية · محافظة الوادي الجديد
                  </p>
                </div>
              </div>

              <div className="inline-flex items-center gap-2 rounded-xl border border-slate-200 bg-slate-50 px-3 py-2 text-xs font-bold text-slate-700">
                <Shield className="h-3.5 w-3.5 text-[var(--color-blue)]" />
                آخر تحديث: {lastUpdatedText}
              </div>
            </div>

            <V2SettingRow
              icon={<User className="h-4 w-4" />}
              title="الاسم الكامل"
              description="اسمك الرسمي كما يظهر في تقارير وسجلات النظام"
            >
              <label htmlFor="v2-fullname-input" className="sr-only">
                الاسم الكامل
              </label>
              <input
                id="v2-fullname-input"
                type="text"
                value={fullName}
                onChange={(e) => {
                  setFullName(e.target.value);
                  setIsPristine(false);
                }}
                placeholder="أدخل اسمك الكامل"
                className={cn(
                  "min-h-[44px] w-full rounded-xl border bg-white px-4 py-2.5 text-sm font-semibold text-slate-900 transition-colors placeholder:font-normal placeholder:text-slate-500 focus:outline-none focus:ring-2",
                  nameError
                    ? "border-red-400 focus:border-red-500 focus:ring-red-500/20"
                    : "border-slate-300 focus:border-[var(--color-blue)] focus:ring-[var(--color-blue)]/20",
                )}
              />
              {nameError && (
                <p className="mt-1.5 text-xs font-semibold text-red-700">
                  {nameError}
                </p>
              )}
            </V2SettingRow>

            <V2SettingRow
              icon={<Phone className="h-4 w-4" />}
              title="رقم الجوال"
              description="رقم التواصل لاستلام تنبيهات الطوارئ الميدانية"
            >
              <label htmlFor="v2-phone-input" className="sr-only">
                رقم الجوال
              </label>
              <input
                id="v2-phone-input"
                type="tel"
                value={phone}
                onChange={(e) => {
                  setPhone(e.target.value);
                  setIsPristine(false);
                }}
                placeholder="01xxxxxxxxx"
                dir="ltr"
                className="min-h-[44px] w-full rounded-xl border border-slate-300 bg-white px-4 py-2.5 text-left text-sm font-semibold text-slate-900 transition-colors placeholder:font-normal placeholder:text-slate-500 focus:border-[var(--color-blue)] focus:outline-none focus:ring-2 focus:ring-[var(--color-blue)]/20"
              />
            </V2SettingRow>

            <div className="pt-5">
              <AnimatePresence>
                {feedback && (
                  <motion.div
                    initial={{ opacity: 0, y: 4 }}
                    animate={{ opacity: 1, y: 0 }}
                    exit={{ opacity: 0, y: 4 }}
                    className={cn(
                      "mb-4 flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold",
                      feedback.type === "error"
                        ? "border-red-200 bg-red-50 text-red-900"
                        : "border-emerald-200 bg-emerald-50 text-emerald-900",
                    )}
                  >
                    {feedback.type === "error" ? (
                      <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
                    ) : (
                      <CheckCircle2 className="h-5 w-5 shrink-0 text-emerald-600" />
                    )}
                    <span>{feedback.msg}</span>
                  </motion.div>
                )}
              </AnimatePresence>

              <div className="flex flex-wrap items-center justify-between gap-3">
                <div className="flex items-center gap-2">
                  <Button
                    variant="primary"
                    onClick={handleSave}
                    disabled={!isDirty || !!nameError || updateMutation.isPending}
                    className="min-h-[44px] rounded-xl px-6 py-2.5 font-bold"
                    icon={<Save className="h-4 w-4" />}
                  >
                    {updateMutation.isPending
                      ? "جاري الحفظ..."
                      : "حفظ التغييرات"}
                  </Button>

                  {isDirty && (
                    <button
                      type="button"
                      onClick={handleDiscard}
                      className="inline-flex min-h-[44px] cursor-pointer items-center gap-1.5 rounded-xl border border-slate-200 bg-white px-4 py-2 text-xs font-bold text-slate-700 hover:bg-slate-50"
                    >
                      <RotateCcw className="h-3.5 w-3.5" />
                      تراجع
                    </button>
                  )}
                </div>

                {isDirty && (
                  <span className="inline-flex items-center gap-1.5 rounded-full bg-amber-50 px-3 py-1 text-xs font-bold text-amber-800">
                    <span className="h-2 w-2 rounded-full bg-amber-500" />
                    تغييرات غير محفوظة
                  </span>
                )}
              </div>
            </div>
          </>
        )}
      </V2SectionCard>
    </div>
  );
}
