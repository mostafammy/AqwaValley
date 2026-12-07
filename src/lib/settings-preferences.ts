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
export const SAVED_FLASH_MS = 2500;
export const PROFILE_FEEDBACK_MS = 3000;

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
