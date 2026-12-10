"use client";

import { motion } from "framer-motion";
import {
  Accessibility,
  Contrast,
  Eye,
  EyeOff,
  Globe,
  Monitor,
  Sun,
  Type,
  type LucideIcon,
} from "lucide-react";
import { tapFeedback } from "~/lib/motion";
import {
  ACCESSIBILITY_PRESETS,
  CONTRAST_OPTIONS,
  FONT_SIZE_OPTIONS,
  type AccessibilityPresetId,
  type Settings,
} from "~/lib/settings-preferences";
import { cn } from "~/lib/utils";
import {
  DynamicTypeSelector,
  SegmentedControl,
  V2SectionCard,
  V2SettingRow,
  V2Toggle,
} from "./settings-v2-primitives";

const PRESET_ICONS: Record<AccessibilityPresetId, LucideIcon> = {
  standard: Monitor,
  "field-sun": Sun,
  focus: EyeOff,
};

export function AccessibilityV2Tab({
  settings,
  activePreset,
  onUpdate,
  onApplyPreset,
}: {
  settings: Settings;
  activePreset: AccessibilityPresetId | null;
  onUpdate: <K extends keyof Settings>(key: K, value: Settings[K]) => void;
  onApplyPreset: (presetId: AccessibilityPresetId) => void;
}) {
  return (
    <div className="space-y-5">
      <V2SectionCard
        icon={Sun}
        title="أوضاع العرض السريعة"
        subtitle="تهيئة فورية مخصصة لظروف العمل المكتبي والميداني"
      >
        <div className="grid gap-3 sm:grid-cols-3" role="group" aria-label="أوضاع العرض السريعة">
          {ACCESSIBILITY_PRESETS.map((preset) => {
            const Icon = PRESET_ICONS[preset.id];
            const isSelected = activePreset === preset.id;
            return (
              <motion.button
                key={preset.id}
                type="button"
                whileTap={tapFeedback}
                aria-pressed={isSelected}
                onClick={() => onApplyPreset(preset.id)}
                className={cn(
                  "flex min-h-[44px] cursor-pointer flex-col items-start gap-2 rounded-xl border p-3.5 text-right transition-colors focus-visible:outline-none focus-visible:ring-2 focus-visible:ring-[var(--color-blue)]",
                  isSelected
                    ? "border-[var(--color-blue)] bg-[var(--color-blue-light)]/70 ring-1 ring-[var(--color-blue)]/25"
                    : "border-slate-200 bg-white hover:border-slate-300 hover:bg-slate-50/70",
                )}
              >
                <div className="flex w-full items-center justify-between gap-2">
                  <span
                    className={cn(
                      "flex h-8 w-8 items-center justify-center rounded-lg",
                      isSelected
                        ? "bg-[var(--color-blue)] text-white"
                        : "bg-slate-100 text-slate-700",
                    )}
                  >
                    <Icon className="h-4 w-4" />
                  </span>
                  {isSelected && (
                    <span className="rounded-full bg-[var(--color-blue)] px-2 py-0.5 text-[10px] font-bold text-white">
                      نشط
                    </span>
                  )}
                </div>
                <div>
                  <div className="text-xs font-extrabold text-slate-900">
                    {preset.label}
                  </div>
                  <p className="mt-0.5 text-[11px] font-medium leading-relaxed text-slate-600">
                    {preset.description}
                  </p>
                </div>
              </motion.button>
            );
          })}
        </div>
      </V2SectionCard>

      <V2SectionCard
        icon={Accessibility}
        title="إمكانية الوصول والعرض"
        subtitle="تُطبَّق التغييرات مباشرةً على كامل البوابة"
      >
        <V2SettingRow
          icon={<Type className="h-4 w-4" />}
          title="حجم الخط"
          description="تدرج ديناميكي للنصوص والجداول وقراءات الآبار"
        >
          <DynamicTypeSelector
            value={settings.fontSize}
            onChange={(v) => onUpdate("fontSize", v)}
            options={FONT_SIZE_OPTIONS}
            ariaLabel="اختر حجم الخط"
          />
        </V2SettingRow>

        <V2SettingRow
          icon={<Contrast className="h-4 w-4" />}
          title="مستوى التباين"
          description="وضع التباين العالي يرفع وضوح الحدود والنصوص إلى معيار AAA"
        >
          <SegmentedControl
            value={settings.contrast}
            onChange={(v) => onUpdate("contrast", v)}
            options={CONTRAST_OPTIONS}
            ariaLabel="اختر مستوى التباين"
            layoutId="v2ContrastPill"
          />
        </V2SettingRow>

        <V2SettingRow
          icon={<Eye className="h-4 w-4" />}
          title="تقليل الحركة"
          description="إيقاف الانتقالات والحركات المستمرة لتجربة هادئة"
          inlineControl={
            <V2Toggle
              id="v2-toggle-motion"
              checked={settings.reduceMotion}
              onChange={(v) => onUpdate("reduceMotion", v)}
              ariaLabel="تقليل الحركة"
            />
          }
        />
      </V2SectionCard>

      <V2SectionCard icon={Globe} title="اللغة والمنطقة">
        <V2SettingRow
          icon={<Globe className="h-4 w-4" />}
          title="العربية — مصر"
          description="محافظة الوادي الجديد · التوقيت المحلي (UTC+2)"
          inlineControl={
            <span className="inline-flex shrink-0 items-center rounded-full bg-slate-100 px-3 py-1 text-xs font-bold text-slate-700">
              اللغة الافتراضية
            </span>
          }
        />
      </V2SectionCard>
    </div>
  );
}
