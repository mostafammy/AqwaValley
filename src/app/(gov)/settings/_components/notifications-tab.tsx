"use client";

import { Bell, BellOff, BellRing } from "lucide-react";
import type { Settings } from "~/lib/settings-preferences";
import { cn } from "~/lib/utils";
import {
  SettingRow,
  SettingsActionsFooter,
  SettingsSectionCard,
  Toggle,
} from "./settings-primitives";

export function NotificationsTab({
  settings,
  onUpdate,
  onReset,
  onSave,
  savedFlash,
}: {
  settings: Settings;
  onUpdate: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  onReset: () => void;
  onSave: () => void;
  savedFlash: boolean;
}) {
  return (
    <>
      <SettingsSectionCard icon={Bell} title="الإشعارات">
        <SettingRow
          icon={<Bell size={16} />}
          title="إشعارات التنبيهات الحرجة"
          description="تنبيهات فورية عند اكتشاف تجاوزات أو أعطال في منظومة المياه"
        >
          <label
            htmlFor="toggle-notif"
            className="flex cursor-pointer items-center justify-between gap-3 rounded-xl border border-slate-100 bg-slate-50/50 p-4"
          >
            <div className="flex items-center gap-3">
              <span
                className={cn(
                  "rounded-lg p-2",
                  settings.notifications
                    ? "bg-blue-50 text-blue-600"
                    : "bg-slate-100 text-slate-400",
                )}
              >
                {settings.notifications ? (
                  <BellRing size={18} />
                ) : (
                  <BellOff size={18} />
                )}
              </span>
              <div>
                <div className="text-sm font-bold text-slate-800">
                  {settings.notifications
                    ? "الإشعارات مُفعَّلة"
                    : "الإشعارات معطَّلة"}
                </div>
                <div className="text-xs text-slate-400">
                  {settings.notifications
                    ? "ستتلقى تنبيهات فورية عند وجود أعطال أو تجاوزات"
                    : "لن تتلقى أي إشعارات من النظام"}
                </div>
              </div>
            </div>
            <Toggle
              id="toggle-notif"
              checked={settings.notifications}
              onChange={(v) => onUpdate("notifications", v)}
            />
          </label>
        </SettingRow>
      </SettingsSectionCard>

      <SettingsActionsFooter
        onReset={onReset}
        onSave={onSave}
        savedFlash={savedFlash}
      />
    </>
  );
}
