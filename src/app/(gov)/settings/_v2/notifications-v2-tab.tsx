"use client";

import { AnimatePresence, motion } from "framer-motion";
import {
  AlertTriangle,
  Bell,
  BellOff,
  BellRing,
  Clock,
  Send,
  ShieldAlert,
  TrendingUp,
  X,
  type LucideIcon,
} from "lucide-react";
import { useState } from "react";
import { useAutoDismissTimer } from "~/lib/hooks";
import { tapFeedback } from "~/lib/motion";
import type {
  NotificationRoutingPrefs,
  Settings,
} from "~/lib/settings-preferences";
import { cn } from "~/lib/utils";
import {
  V2SectionCard,
  V2SettingRow,
  V2Toggle,
} from "./settings-v2-primitives";

const TEST_ALERT_DURATION_MS = 5000;

interface RoutingItemConfig {
  key: "criticalAlerts" | "quotaWarnings" | "dailyDigest";
  icon: LucideIcon;
  title: string;
  description: string;
  badge: string;
}

const ROUTING_ITEMS: ReadonlyArray<RoutingItemConfig> = [
  {
    key: "criticalAlerts",
    icon: ShieldAlert,
    title: "تنبيهات الأعطال الحرجة",
    description: "انخفاض منسوب حاد، توقف مضخة، أو خلل في الحساسات",
    badge: "فوري + تنبيه صوتي",
  },
  {
    key: "quotaWarnings",
    icon: TrendingUp,
    title: "تحذيرات تجاوز الحصص",
    description: "إشعار عند اقتراب الاستهلاك من 85% من الحصة اليومية",
    badge: "داخل النظام",
  },
  {
    key: "dailyDigest",
    icon: Clock,
    title: "الملخص الهيدرولوجي اليومي",
    description: "تقرير مجمّع لحالة الآبار والسحب اليومي في المراكز",
    badge: "08:00 ص",
  },
];

export function NotificationsV2Tab({
  settings,
  notificationPrefs,
  onUpdateSetting,
  onUpdateRouting,
}: {
  settings: Settings;
  notificationPrefs: NotificationRoutingPrefs;
  onUpdateSetting: <K extends keyof Settings>(
    key: K,
    value: Settings[K],
  ) => void;
  onUpdateRouting: <K extends keyof NotificationRoutingPrefs>(
    key: K,
    value: NotificationRoutingPrefs[K],
  ) => void;
}) {
  const [testAlertVisible, setTestAlertVisible] = useState(false);
  const { schedule } = useAutoDismissTimer();

  const triggerTestAlert = () => {
    setTestAlertVisible(true);
    schedule(() => setTestAlertVisible(false), TEST_ALERT_DURATION_MS);
  };

  return (
    <div className="space-y-5">
      <V2SectionCard
        icon={Bell}
        title="مركز الإشعارات والتنبيهات"
        subtitle="تحكم في قنوات التنبيه لحماية منظومة المياه"
        action={
          <motion.button
            type="button"
            whileTap={tapFeedback}
            disabled={!settings.notifications}
            onClick={triggerTestAlert}
            className="inline-flex min-h-[44px] cursor-pointer items-center gap-2 rounded-xl border border-[var(--color-blue)]/30 bg-[var(--color-blue-light)] px-3.5 py-2 text-xs font-bold text-[var(--color-blue)] transition-colors hover:bg-[var(--color-blue)] hover:text-white disabled:cursor-not-allowed disabled:opacity-45"
          >
            <Send className="h-3.5 w-3.5" />
            إرسال تنبيه تجريبي
          </motion.button>
        }
      >
        <V2SettingRow
          icon={
            settings.notifications ? (
              <BellRing className="h-4 w-4" />
            ) : (
              <BellOff className="h-4 w-4" />
            )
          }
          title={
            settings.notifications
              ? "الإشعارات العامة مُفعَّلة"
              : "الإشعارات العامة معطَّلة"
          }
          description={
            settings.notifications
              ? "تستقبل تنبيهات المراقبة الفورية وفق القواعد المحددة أدناه"
              : "تم إيقاف جميع تنبيهات النظام مؤقتاً"
          }
          inlineControl={
            <V2Toggle
              id="v2-toggle-notif-master"
              checked={settings.notifications}
              onChange={(v) => onUpdateSetting("notifications", v)}
              ariaLabel="تفعيل الإشعارات العامة"
            />
          }
        />

        <div
          className={cn(
            "divide-y divide-slate-200/70 transition-opacity",
            !settings.notifications && "pointer-events-none opacity-45",
          )}
        >
          {ROUTING_ITEMS.map((item) => {
            const Icon = item.icon;
            const checked = notificationPrefs[item.key];
            return (
              <V2SettingRow
                key={item.key}
                icon={<Icon className="h-4 w-4" />}
                title={item.title}
                description={item.description}
                inlineControl={
                  <div className="flex items-center gap-3">
                    <span className="hidden rounded-full bg-slate-100 px-2.5 py-1 text-[11px] font-bold text-slate-700 sm:inline-flex">
                      {item.badge}
                    </span>
                    <V2Toggle
                      id={`v2-toggle-${item.key}`}
                      checked={checked}
                      disabled={!settings.notifications}
                      onChange={(v) => onUpdateRouting(item.key, v)}
                      ariaLabel={item.title}
                    />
                  </div>
                }
              />
            );
          })}
        </div>

        <V2SettingRow
          icon={<Clock className="h-4 w-4" />}
          title="ساعات الهدوء الليلي (22:00 – 06:00)"
          description="تأجيل التنبيهات غير الحرجة ليلاً — التنبيهات الحرجة تتجاوز ساعات الهدوء تلقائياً"
          inlineControl={
            <V2Toggle
              id="v2-toggle-quiet-hours"
              checked={notificationPrefs.quietHoursEnabled}
              disabled={!settings.notifications}
              onChange={(v) => onUpdateRouting("quietHoursEnabled", v)}
              ariaLabel="تفعيل ساعات الهدوء الليلي"
            />
          }
        />
      </V2SectionCard>

      <AnimatePresence>
        {testAlertVisible && (
          <motion.div
            role="alert"
            initial={{ opacity: 0, y: 10, scale: 0.98 }}
            animate={{ opacity: 1, y: 0, scale: 1 }}
            exit={{ opacity: 0, y: 6, scale: 0.98 }}
            className="flex items-start justify-between gap-3 rounded-2xl border border-amber-300 bg-amber-50 p-4 shadow-md"
          >
            <div className="flex items-start gap-3">
              <span className="mt-0.5 flex h-9 w-9 shrink-0 items-center justify-center rounded-xl bg-amber-100 text-amber-800">
                <AlertTriangle className="h-4 w-4" />
              </span>
              <div>
                <div className="text-sm font-extrabold text-amber-950">
                  تنبيه تجريبي: بئر الداخلة #07
                </div>
                <p className="mt-0.5 text-xs font-semibold text-amber-900">
                  انخفاض مفاجئ في الضغط الهيدروليكي بنسبة 18% — تم التوجيه حسب
                  إعداداتك الحالية.
                </p>
              </div>
            </div>
            <button
              type="button"
              onClick={() => setTestAlertVisible(false)}
              aria-label="إغلاق التنبيه التجريبي"
              className="inline-flex min-h-[44px] min-w-[44px] cursor-pointer items-center justify-center rounded-xl text-amber-900 hover:bg-amber-100"
            >
              <X className="h-4 w-4" />
            </button>
          </motion.div>
        )}
      </AnimatePresence>
    </div>
  );
}
