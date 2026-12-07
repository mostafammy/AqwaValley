"use client";

import { AnimatePresence, motion, MotionConfig } from "framer-motion";
import { Accessibility, Bell, User, type LucideIcon } from "lucide-react";
import { useState, type ReactNode } from "react";
import { springs, tapFeedback, variants } from "~/lib/motion";
import { cn } from "~/lib/utils";
import { AccessibilityTab } from "./accessibility-tab";
import { NotificationsTab } from "./notifications-tab";
import { ProfileTab } from "./profile-tab";
import { useSettings } from "./use-settings";

type TabId = "accessibility" | "notifications" | "profile";

const TAB_ITEMS: ReadonlyArray<{
  id: TabId;
  label: string;
  icon: LucideIcon;
}> = [
  { id: "accessibility", label: "إمكانية الوصول", icon: Accessibility },
  { id: "notifications", label: "الإشعارات", icon: Bell },
  { id: "profile", label: "الملف الشخصي", icon: User },
];

export function SettingsClient() {
  const { settings, update, save, reset, savedFlash, loaded } = useSettings();
  const [activeTab, setActiveTab] = useState<TabId>("accessibility");

  if (!loaded) {
    return (
      <div className="flex h-64 items-center justify-center">
        <div className="h-8 w-8 animate-spin rounded-full border-4 border-blue-500 border-t-transparent" />
      </div>
    );
  }

  const handleSave = () => save(settings);

  const tabPanels: Record<TabId, () => ReactNode> = {
    accessibility: () => (
      <AccessibilityTab
        settings={settings}
        onUpdate={update}
        onReset={reset}
        onSave={handleSave}
        savedFlash={savedFlash}
      />
    ),
    notifications: () => (
      <NotificationsTab
        settings={settings}
        onUpdate={update}
        onReset={reset}
        onSave={handleSave}
        savedFlash={savedFlash}
      />
    ),
    profile: () => <ProfileTab />,
  };

  return (
    <MotionConfig reducedMotion={settings.reduceMotion ? "always" : "never"}>
      <motion.div
        initial="hidden"
        animate="show"
        variants={variants.staggerContainer}
        className="mx-auto max-w-3xl space-y-6 p-4 md:p-6"
        dir="rtl"
      >
        <motion.div
          variants={variants.fadeSlideUp}
          className="flex items-center gap-4"
        >
          <div className="flex h-12 w-12 shrink-0 items-center justify-center rounded-2xl bg-gradient-to-br from-blue-400/20 to-blue-600/20 ring-1 ring-blue-400/20">
            <Accessibility size={22} className="text-blue-500" />
          </div>
          <div>
            <h1 className="text-2xl font-black tracking-tight text-slate-800 md:text-3xl">
              الإعدادات
            </h1>
            <p className="mt-0.5 text-sm font-semibold text-slate-400">
              تخصيص تجربتك — تُطبَّق التغييرات فوراً
            </p>
          </div>
        </motion.div>

        <motion.div variants={variants.fadeSlideUp}>
          <div
            className="scrollbar-hide relative flex gap-1 overflow-x-auto rounded-2xl border border-slate-100 bg-slate-50 p-1.5"
            role="tablist"
          >
            {TAB_ITEMS.map((tab) => {
              const isActive = activeTab === tab.id;
              const Icon = tab.icon;
              return (
                <motion.button
                  key={tab.id}
                  type="button"
                  role="tab"
                  aria-selected={isActive}
                  aria-controls={`tabpanel-${tab.id}`}
                  id={`tab-${tab.id}`}
                  whileTap={tapFeedback}
                  onClick={() => setActiveTab(tab.id)}
                  className={cn(
                    "relative z-10 flex shrink-0 items-center gap-2 whitespace-nowrap rounded-xl px-4 py-2.5 text-sm font-bold transition-colors",
                    isActive
                      ? "text-slate-900"
                      : "text-slate-500 hover:text-slate-700",
                  )}
                >
                  <span
                    className={isActive ? "text-blue-600" : "text-slate-400"}
                  >
                    <Icon size={16} />
                  </span>
                  {tab.label}
                  {isActive && (
                    <motion.div
                      layoutId="activeTabBg"
                      className="absolute inset-0 -z-10 rounded-xl bg-white shadow-sm"
                      transition={springs.silk}
                    />
                  )}
                </motion.button>
              );
            })}
          </div>
        </motion.div>

        <motion.div variants={variants.fadeSlideUp}>
          <AnimatePresence mode="wait">
            <motion.div
              key={activeTab}
              id={`tabpanel-${activeTab}`}
              role="tabpanel"
              aria-labelledby={`tab-${activeTab}`}
              initial="hidden"
              animate="show"
              exit="exit"
              variants={variants.fadeSlideUp}
            >
              {tabPanels[activeTab]()}
            </motion.div>
          </AnimatePresence>
        </motion.div>
      </motion.div>
    </MotionConfig>
  );
}
