"use client";

import { Accessibility, Contrast, Eye, Languages, Type } from "lucide-react";
import {
  CONTRAST_OPTIONS,
  FONT_SIZE_OPTIONS,
  type Settings,
} from "~/lib/settings-preferences";
import {
  PillGroup,
  SettingRow,
  SettingsActionsFooter,
  SettingsSectionCard,
  Toggle,
} from "./settings-primitives";

export function AccessibilityTab({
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
      <SettingsSectionCard icon={Accessibility} title="إمكانية الوصول">
        <SettingRow
          icon={<Type size={16} />}
          title="حجم الخط"
          description="غيّر حجم النص في جميع أنحاء التطبيق"
        >
          <PillGroup
            value={settings.fontSize}
            onChange={(v) => onUpdate("fontSize", v)}
            options={FONT_SIZE_OPTIONS}
          />
          <div className="rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3 text-xs text-slate-500">
            معاينة:{" "}
            <span className="font-bold text-slate-800">
              هذا نص تجريبي لمعاينة حجم الخط المختار
            </span>
          </div>
        </SettingRow>

        <SettingRow
          icon={<Contrast size={16} />}
          title="مستوى التباين"
          description="التباين العالي يُسهّل القراءة لمستخدمي ضعف البصر"
        >
          <PillGroup
            value={settings.contrast}
            onChange={(v) => onUpdate("contrast", v)}
            options={CONTRAST_OPTIONS}
          />
        </SettingRow>

        <SettingRow
          icon={<Eye size={16} />}
          title="تقليل الحركة"
          description="تعطيل الرسوم المتحركة لمن يعانون من حساسية الحركة"
        >
          <label
            htmlFor="toggle-motion"
            className="flex cursor-pointer items-center gap-3"
          >
            <Toggle
              id="toggle-motion"
              checked={settings.reduceMotion}
              onChange={(v) => onUpdate("reduceMotion", v)}
            />
            <span className="text-sm font-semibold text-slate-700">
              {settings.reduceMotion
                ? "مُفعَّل — الرسوم المتحركة مُقلَّلة"
                : "معطَّل — الرسوم المتحركة مُفعَّلة"}
            </span>
          </label>
        </SettingRow>
      </SettingsSectionCard>

      <div className="mt-4">
        <SettingsSectionCard
          icon={Languages}
          title="اللغة والمنطقة"
          cardClassName="shadow-sm"
        >
          <SettingRow
            icon={<Languages size={16} />}
            title="لغة الواجهة"
            description="اللغة المعروضة حالياً في النظام"
          >
            <div className="flex items-center gap-3 rounded-xl border border-slate-100 bg-slate-50/50 px-4 py-3">
              <span className="text-xl">🇸🇦</span>
              <div>
                <div className="text-sm font-bold text-slate-800">العربية</div>
                <div className="text-xs text-slate-400">
                  اللغة الافتراضية للنظام — لا يمكن تغييرها حالياً
                </div>
              </div>
            </div>
          </SettingRow>
        </SettingsSectionCard>
      </div>

      <SettingsActionsFooter
        onReset={onReset}
        onSave={onSave}
        savedFlash={savedFlash}
      />
    </>
  );
}
