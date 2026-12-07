"use client";

import { AnimatePresence, motion } from "framer-motion";
import { AlertCircle, CheckCircle2, Phone, Save, User } from "lucide-react";
import { useEffect, useState } from "react";
import { Button } from "~/app/_components/UI/Button";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { useAutoDismissTimer } from "~/lib/hooks";
import { PROFILE_FEEDBACK_MS } from "~/lib/settings-preferences";
import { cn } from "~/lib/utils";
import { api, type RouterInputs } from "~/trpc/react";
import { SettingRow, SettingsSectionCard } from "./settings-primitives";

interface FeedbackState {
  type: "success" | "error";
  msg: string;
}

export function ProfileTab() {
  const { data: profile, isLoading, error } = api.users.getProfile.useQuery();
  const [fullName, setFullName] = useState("");
  const [phone, setPhone] = useState("");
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
    onSuccess: () => {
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

  const handleSave = () => {
    setFeedback(null);
    const payload: RouterInputs["users"]["updateProfile"] = {
      fullName: fullName.trim() || undefined,
      phone: phone.trim() || undefined,
    };
    updateMutation.mutate(payload);
  };

  return (
    <SettingsSectionCard icon={User} title="الملف الشخصي">
      {isLoading ? (
        <div className="space-y-4">
          <Skeleton className="h-14 rounded-xl" />
          <Skeleton className="h-14 rounded-xl" />
        </div>
      ) : error ? (
        <motion.div
          initial={{ opacity: 0, scale: 0.95 }}
          animate={{ opacity: 1, scale: 1 }}
          className="flex items-center gap-3 rounded-xl border border-red-200 bg-red-50/50 p-4"
        >
          <AlertCircle className="h-5 w-5 shrink-0 text-red-600" />
          <div>
            <p className="font-semibold text-red-800">
              خطأ في تحميل الملف الشخصي
            </p>
            <p className="mt-1 text-sm text-red-700">
              يرجى محاولة إعادة تحميل الصفحة
            </p>
          </div>
        </motion.div>
      ) : (
        <div className="space-y-5">
          <SettingRow
            icon={<User size={16} />}
            title="الاسم الكامل"
            description="اسمك كما يظهر للآخرين في النظام"
          >
            <label htmlFor="fullname-input" className="sr-only">
              الاسم الكامل
            </label>
            <input
              id="fullname-input"
              type="text"
              value={fullName}
              onChange={(e) => {
                setFullName(e.target.value);
                setIsPristine(false);
              }}
              placeholder="أدخل اسمك الكامل"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-sm font-semibold text-slate-800 transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </SettingRow>

          <SettingRow
            icon={<Phone size={16} />}
            title="رقم الجوال"
            description="رقم التواصل الخاص بحسابك"
          >
            <label htmlFor="phone-input" className="sr-only">
              رقم الجوال
            </label>
            <input
              id="phone-input"
              type="tel"
              value={phone}
              onChange={(e) => {
                setPhone(e.target.value);
                setIsPristine(false);
              }}
              placeholder="05xxxxxxxx"
              dir="ltr"
              className="w-full rounded-xl border border-slate-200 bg-white px-4 py-3 text-left text-sm font-semibold text-slate-800 transition-all placeholder:font-normal placeholder:text-slate-400 focus:border-blue-400 focus:outline-none focus:ring-2 focus:ring-blue-500/20"
            />
          </SettingRow>

          <AnimatePresence>
            {feedback && (
              <motion.div
                initial={{ opacity: 0, scale: 0.95 }}
                animate={{ opacity: 1, scale: 1 }}
                exit={{ opacity: 0, scale: 0.95 }}
                className={cn(
                  "flex items-center gap-2.5 rounded-xl border p-3.5 text-sm font-semibold",
                  feedback.type === "error"
                    ? "border-red-200 bg-red-50/50 text-red-800"
                    : "border-emerald-200 bg-emerald-50/50 text-emerald-800",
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

          <div className="flex justify-start pt-2">
            <Button
              variant="primary"
              onClick={handleSave}
              disabled={updateMutation.isPending}
              className="rounded-xl px-6 py-2.5 font-bold"
              icon={<Save className="h-4 w-4" />}
            >
              {updateMutation.isPending ? "جاري الحفظ..." : "حفظ التغييرات"}
            </Button>
          </div>
        </div>
      )}
    </SettingsSectionCard>
  );
}
