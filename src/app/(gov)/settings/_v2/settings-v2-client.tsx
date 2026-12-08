"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import {
  Accessibility,
  Bell,
  SlidersHorizontal,
  User,
  type LucideIcon,
} from "lucide-react";
import { useRef, useState, type KeyboardEvent, type ReactNode } from "react";
import { Skeleton } from "~/app/_components/UI/Skeleton";
import { springs, tapFeedback, variants } from "~/lib/motion";
import { cn } from "~/lib/utils";
import type { RouterOutputs } from "~/trpc/react";
import { AccessibilityV2Tab } from "./accessibility-v2-tab";
import { LivePreviewCard } from "./live-preview-card";
import { NotificationsV2Tab } from "./notifications-v2-tab";
import { ProfileV2Tab } from "./profile-v2-tab";
import { AutoSavePill, V2ResetControl } from "./settings-v2-primitives";
import { useSettingsV2 } from "./use-settings-v2";

type TabId = "accessibility" | "notifications" | "profile";

interface TabItem {
  id: TabId;
  label: string;
  subtitle: string;
  icon: LucideIcon;
}

const TAB_ITEMS: ReadonlyArray<TabItem> = [
  {
    id: "accessibility",
    label: "إمكانية الوصول",
    subtitle: "الخط، التباين، والحركة",
    icon: Accessibility,
  },
  {
    id: "notifications",
    label: "الإشعارات",
    subtitle: "قنوات التنبيه والهدوء",
    icon: Bell,
  },
  {
    id: "profile",
    label: "الملف الشخصي",
    subtitle: "بيانات المشغّل الموثّق",
    icon: User,
  },
];

function SettingsV2Skeleton() {
  return (
    <div className="mx-auto max-w-6xl space-y-6 p-4 md:p-6" dir="rtl" role="status" aria-busy="true">
      <Skeleton className="h-14 w-72 rounded-2xl" />
      <div className="grid gap-6 lg:grid-cols-[240px_1fr]">
        <Skeleton className="h-44 rounded-2xl" />
        <Skeleton className="h-96 rounded-2xl" />
      </div>
    </div>
  );
}

export function SettingsV2Client({
  initialProfile,
}: {
  initialProfile?: RouterOutputs["users"]["getProfile"] | null;
}) {
  const {
    settings,
    notificationPrefs,
    activePreset,
    isDefaultState,
    savedFlash,
    loaded,
    updateSetting,
    applyPreset,
    updateNotificationPref,
    resetAll,
  } = useSettingsV2();

  const [activeTab, setActiveTab] = useState<TabId>("accessibility");
  const tabRefs = useRef<Array<HTMLButtonElement | null>>([]);

  if (!loaded) {
    return <SettingsV2Skeleton />;
  }

  const handleTabKeyDown = (e: KeyboardEvent<HTMLButtonElement>, idx: number) => {
    let nextIdx: number | null = null;
    if (e.key === "ArrowDown" || e.key === "ArrowLeft") {
      nextIdx = (idx + 1) % TAB_ITEMS.length;
    } else if (e.key === "ArrowUp" || e.key === "ArrowRight") {
      nextIdx = (idx - 1 + TAB_ITEMS.length) % TAB_ITEMS.length;
    } else if (e.key === "Home") {
      nextIdx = 0;
    } else if (e.key === "End") {
      nextIdx = TAB_ITEMS.length - 1;
    }

    if (nextIdx === null) return;
    e.preventDefault();
    const target = TAB_ITEMS[nextIdx];
    if (!target) return;
    setActiveTab(target.id);
    tabRefs.current[nextIdx]?.focus();
  };

  const tabPanels: Record<TabId, () => ReactNode> = {
    accessibility: () => (
      <div className="grid items-start gap-5 xl:grid-cols-[1fr_320px]">
        <AccessibilityV2Tab
          settings={settings}
          activePreset={activePreset}
          onUpdate={updateSetting}
          onApplyPreset={applyPreset}
        />
        <div className="xl:sticky xl:top-6">
          <LivePreviewCard settings={settings} />
        </div>
      </div>
    ),
    notifications: () => (
      <NotificationsV2Tab
        settings={settings}
        notificationPrefs={notificationPrefs}
        onUpdateSetting={updateSetting}
        onUpdateRouting={updateNotificationPref}
      />
    ),
    profile: () => <ProfileV2Tab initialProfile={initialProfile} />,
  };

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? "always" : "user"}>
      <motion.div
        initial="hidden"
        animate="show"
        variants={variants.staggerContainer}
        className="mx-auto max-w-6xl space-y-6 p-4 md:p-6"
        dir="rtl"
      >
        <motion.header
          variants={variants.fadeSlideUp}
          className="flex flex-wrap items-center justify-between gap-4 border-b border-slate-200/80 pb-5"
        >
          <div className="flex items-center gap-3.5">
            <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-[var(--color-navy)] text-white shadow-sm">
              <SlidersHorizontal className="h-5 w-5" />
            </div>
            <div>
              <h1 className="text-2xl font-black tracking-tight text-slate-900 md:text-3xl">
                مركز التحكم والإعدادات
              </h1>
              <p className="mt-0.5 text-sm font-medium text-slate-600">
                تخصيص العرض والتنبيهات وحساب المشغّل — حفظ فوري تلقائي
              </p>
            </div>
          </div>

          <div className="flex flex-wrap items-center gap-2.5">
            <AutoSavePill savedFlash={savedFlash} />
            {activeTab !== "profile" && (
              <V2ResetControl
                disabled={isDefaultState}
                onConfirmReset={resetAll}
              />
            )}
          </div>
        </motion.header>

        <div className="grid items-start gap-6 lg:grid-cols-[240px_1fr]">
          <motion.nav
            variants={variants.fadeSlideUp}
            aria-label="أقسام الإعدادات"
          >
            <div
              role="tablist"
              aria-orientation="vertical"
              className="scrollbar-hide flex gap-1.5 overflow-x-auto rounded-2xl border border-[var(--color-border-card)] bg-[var(--color-card)] p-2 shadow-sm lg:flex-col"
            >
              {TAB_ITEMS.map((tab, idx) => {
                const isActive = activeTab === tab.id;
                const Icon = tab.icon;
                return (
                  <motion.button
                    key={tab.id}
                    ref={(el) => {
                      tabRefs.current[idx] = el;
                    }}
                    type="button"
                    role="tab"
                    id={`v2-tab-${tab.id}`}
                    aria-selected={isActive}
                    aria-controls={`v2-tabpanel-${tab.id}`}
                    tabIndex={isActive ? 0 : -1}
                    whileTap={tapFeedback}
                    onClick={() => setActiveTab(tab.id)}
                    onKeyDown={(e) => handleTabKeyDown(e, idx)}
                    className={cn(
                      "relative z-10 flex min-h-[48px] shrink-0 cursor-pointer items-center gap-3 rounded-xl px-3.5 py-2.5 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)]",
                      isActive
                        ? "text-[var(--color-blue)]"
                        : "text-slate-700 hover:bg-slate-50 hover:text-slate-950",
                    )}
                  >
                    {isActive && (
                      <motion.span
                        layoutId="v2SettingsSidebarPill"
                        transition={springs.silk}
                        className="absolute inset-0 -z-10 rounded-xl bg-[var(--color-blue-light)] ring-1 ring-[var(--color-blue)]/20"
                      />
                    )}
                    <span
                      className={cn(
                        "flex h-8 w-8 shrink-0 items-center justify-center rounded-lg",
                        isActive
                          ? "bg-[var(--color-blue)] text-white"
                          : "bg-slate-100 text-slate-600",
                      )}
                    >
                      <Icon className="h-4 w-4" />
                    </span>
                    <span className="whitespace-nowrap">
                      <span className="block text-sm font-extrabold">
                        {tab.label}
                      </span>
                      <span className="hidden text-[11px] font-medium text-slate-600 lg:block">
                        {tab.subtitle}
                      </span>
                    </span>
                  </motion.button>
                );
              })}
            </div>
          </motion.nav>

          <motion.div variants={variants.fadeSlideUp}>
            <AnimatePresence mode="wait">
              <motion.div
                key={activeTab}
                id={`v2-tabpanel-${activeTab}`}
                role="tabpanel"
                aria-labelledby={`v2-tab-${activeTab}`}
                initial="hidden"
                animate="show"
                exit="exit"
                variants={variants.fadeSlideUp}
              >
                {tabPanels[activeTab]()}
              </motion.div>
            </AnimatePresence>
          </motion.div>
        </div>
      </motion.div>
    </MotionConfig>
  );
}
