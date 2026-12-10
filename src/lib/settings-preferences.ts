export const FONT_SIZES = ["sm", "md", "lg", "xl"] as const;
export const CONTRAST_MODES = ["normal", "high"] as const;

export type FontSize = (typeof FONT_SIZES)[number];
export type ContrastMode = (typeof CONTRAST_MODES)[number];

export interface Settings {
  fontSize: FontSize;
  contrast: ContrastMode;
  reduceMotion: boolean;
  notifications: boolean;
}

export const DEFAULT_SETTINGS: Settings = {
  fontSize: "md",
  contrast: "normal",
  reduceMotion: false,
  notifications: true,
};

export const SETTINGS_STORAGE_KEY = "aquavalley:settings:v2";
export const NOTIFICATION_PREFS_STORAGE_KEY = "aquavalley:settings:notifications:v1";
export const SAVED_FLASH_MS = 2500;
export const PROFILE_FEEDBACK_MS = 3000;

export type AccessibilityPresetId = "standard" | "field-sun" | "focus";

export interface AccessibilityPreset {
  id: AccessibilityPresetId;
  label: string;
  description: string;
  settings: Pick<Settings, "fontSize" | "contrast" | "reduceMotion">;
}

export const ACCESSIBILITY_PRESETS: ReadonlyArray<AccessibilityPreset> = [
  {
    id: "standard",
    label: "الوضع القياسي",
    description: "توازن مثالي للاستخدام المكتبي اليومي",
    settings: { fontSize: "md", contrast: "normal", reduceMotion: false },
  },
  {
    id: "field-sun",
    label: "وضع الحقل تحت الشمس",
    description: "خط كبير وتباين AAA للقراءة الميدانية في الوادي الجديد",
    settings: { fontSize: "lg", contrast: "high", reduceMotion: false },
  },
  {
    id: "focus",
    label: "هدوء بصري",
    description: "تعطيل كامل للحركات لتجربة مركزة ومريحة",
    settings: { fontSize: "md", contrast: "normal", reduceMotion: true },
  },
];

export interface NotificationRoutingPrefs {
  criticalAlerts: boolean;
  quotaWarnings: boolean;
  dailyDigest: boolean;
  quietHoursEnabled: boolean;
  quietStart: string;
  quietEnd: string;
}

export const DEFAULT_NOTIFICATION_PREFS: NotificationRoutingPrefs = {
  criticalAlerts: true,
  quotaWarnings: true,
  dailyDigest: false,
  quietHoursEnabled: false,
  quietStart: "22:00",
  quietEnd: "06:00",
};

export const FONT_SIZE_OPTIONS: ReadonlyArray<{
  value: FontSize;
  label: string;
}> = [
  { value: "sm", label: "صغير" },
  { value: "md", label: "متوسط" },
  { value: "lg", label: "كبير" },
  { value: "xl", label: "أكبر" },
];

export const CONTRAST_OPTIONS: ReadonlyArray<{
  value: ContrastMode;
  label: string;
}> = [
  { value: "normal", label: "عادي" },
  { value: "high", label: "تباين عالٍ" },
];

function isOneOf<T extends string>(
  value: unknown,
  allowed: readonly T[],
): value is T {
  return typeof value === "string" && (allowed as readonly string[]).includes(value);
}

export function parseSettings(raw: string | null): Settings {
  if (!raw) return DEFAULT_SETTINGS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") {
      return DEFAULT_SETTINGS;
    }
    const record = parsed as Record<string, unknown>;
    return {
      fontSize: isOneOf(record.fontSize, FONT_SIZES)
        ? record.fontSize
        : DEFAULT_SETTINGS.fontSize,
      contrast: isOneOf(record.contrast, CONTRAST_MODES)
        ? record.contrast
        : DEFAULT_SETTINGS.contrast,
      reduceMotion:
        typeof record.reduceMotion === "boolean"
          ? record.reduceMotion
          : DEFAULT_SETTINGS.reduceMotion,
      notifications:
        typeof record.notifications === "boolean"
          ? record.notifications
          : DEFAULT_SETTINGS.notifications,
    };
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function applySettingsToDom(s: Settings): void {
  const html = document.documentElement;
  html.setAttribute("data-font-size", s.fontSize);
  html.setAttribute("data-contrast", s.contrast);
  html.setAttribute("data-reduce-motion", String(s.reduceMotion));
}

export function loadFromStorage(): Settings {
  try {
    return parseSettings(localStorage.getItem(SETTINGS_STORAGE_KEY));
  } catch {
    return DEFAULT_SETTINGS;
  }
}

export function saveToStorage(s: Settings): void {
  localStorage.setItem(SETTINGS_STORAGE_KEY, JSON.stringify(s));
}

export function clearSettingsStorage(): void {
  localStorage.removeItem(SETTINGS_STORAGE_KEY);
}

export function resolveActivePreset(
  s: Pick<Settings, "fontSize" | "contrast" | "reduceMotion">,
): AccessibilityPresetId | null {
  const match = ACCESSIBILITY_PRESETS.find(
    (preset) =>
      preset.settings.fontSize === s.fontSize &&
      preset.settings.contrast === s.contrast &&
      preset.settings.reduceMotion === s.reduceMotion,
  );
  return match ? match.id : null;
}

export function parseNotificationPrefs(
  raw: string | null,
): NotificationRoutingPrefs {
  if (!raw) return DEFAULT_NOTIFICATION_PREFS;
  try {
    const parsed: unknown = JSON.parse(raw);
    if (!parsed || typeof parsed !== "object") return DEFAULT_NOTIFICATION_PREFS;
    const record = parsed as Record<string, unknown>;
    return {
      criticalAlerts:
        typeof record.criticalAlerts === "boolean"
          ? record.criticalAlerts
          : DEFAULT_NOTIFICATION_PREFS.criticalAlerts,
      quotaWarnings:
        typeof record.quotaWarnings === "boolean"
          ? record.quotaWarnings
          : DEFAULT_NOTIFICATION_PREFS.quotaWarnings,
      dailyDigest:
        typeof record.dailyDigest === "boolean"
          ? record.dailyDigest
          : DEFAULT_NOTIFICATION_PREFS.dailyDigest,
      quietHoursEnabled:
        typeof record.quietHoursEnabled === "boolean"
          ? record.quietHoursEnabled
          : DEFAULT_NOTIFICATION_PREFS.quietHoursEnabled,
      quietStart:
        typeof record.quietStart === "string" && record.quietStart.length > 0
          ? record.quietStart
          : DEFAULT_NOTIFICATION_PREFS.quietStart,
      quietEnd:
        typeof record.quietEnd === "string" && record.quietEnd.length > 0
          ? record.quietEnd
          : DEFAULT_NOTIFICATION_PREFS.quietEnd,
    };
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function loadNotificationPrefsFromStorage(): NotificationRoutingPrefs {
  try {
    return parseNotificationPrefs(
      localStorage.getItem(NOTIFICATION_PREFS_STORAGE_KEY),
    );
  } catch {
    return DEFAULT_NOTIFICATION_PREFS;
  }
}

export function saveNotificationPrefsToStorage(
  prefs: NotificationRoutingPrefs,
): void {
  localStorage.setItem(NOTIFICATION_PREFS_STORAGE_KEY, JSON.stringify(prefs));
}

export function clearNotificationPrefsStorage(): void {
  localStorage.removeItem(NOTIFICATION_PREFS_STORAGE_KEY);
}
