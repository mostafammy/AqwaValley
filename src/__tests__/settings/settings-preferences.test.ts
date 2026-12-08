import { afterEach, describe, expect, it, vi } from "vitest";
import {
  ACCESSIBILITY_PRESETS,
  applySettingsToDom,
  clearNotificationPrefsStorage,
  clearSettingsStorage,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_SETTINGS,
  loadFromStorage,
  loadNotificationPrefsFromStorage,
  NOTIFICATION_PREFS_STORAGE_KEY,
  parseNotificationPrefs,
  parseSettings,
  resolveActivePreset,
  saveNotificationPrefsToStorage,
  saveToStorage,
  SETTINGS_STORAGE_KEY,
} from "~/lib/settings-preferences";

describe("settings-preferences characterization", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
  });

  it("uses exact aquavalley:settings:v2 storage key and defaults", () => {
    expect(SETTINGS_STORAGE_KEY).toBe("aquavalley:settings:v2");
    expect(DEFAULT_SETTINGS).toEqual({
      fontSize: "md",
      contrast: "normal",
      reduceMotion: false,
      notifications: true,
    });
  });

  it("parseSettings handles partial overrides, invalid fields, and malformed JSON", () => {
    expect(parseSettings(null)).toEqual(DEFAULT_SETTINGS);
    expect(parseSettings("{bad json")).toEqual(DEFAULT_SETTINGS);
    expect(
      parseSettings(
        JSON.stringify({ fontSize: "xl", reduceMotion: true, contrast: "bogus" }),
      ),
    ).toEqual({
      fontSize: "xl",
      contrast: "normal",
      reduceMotion: true,
      notifications: true,
    });
  });

  it("loadFromStorage, saveToStorage, clearSettingsStorage, and applySettingsToDom preserve exact contract", () => {
    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });

    const attrs = new Map<string, string>();
    vi.stubGlobal("document", {
      documentElement: {
        setAttribute: (k: string, v: string) => attrs.set(k, v),
      },
    });

    const custom = {
      fontSize: "lg" as const,
      contrast: "high" as const,
      reduceMotion: true,
      notifications: false,
    };

    saveToStorage(custom);
    expect(loadFromStorage()).toEqual(custom);

    applySettingsToDom(custom);
    expect(attrs.get("data-font-size")).toBe("lg");
    expect(attrs.get("data-contrast")).toBe("high");
    expect(attrs.get("data-reduce-motion")).toBe("true");

    clearSettingsStorage();
    expect(loadFromStorage()).toEqual(DEFAULT_SETTINGS);
  });

  it("resolves accessibility presets and handles notification routing prefs safely", () => {
    expect(ACCESSIBILITY_PRESETS.map((p) => p.id)).toEqual([
      "standard",
      "field-sun",
      "focus",
    ]);
    expect(resolveActivePreset(DEFAULT_SETTINGS)).toBe("standard");
    expect(
      resolveActivePreset({
        fontSize: "lg",
        contrast: "high",
        reduceMotion: false,
      }),
    ).toBe("field-sun");
    expect(
      resolveActivePreset({
        fontSize: "xl",
        contrast: "high",
        reduceMotion: true,
      }),
    ).toBeNull();

    expect(parseNotificationPrefs(null)).toEqual(DEFAULT_NOTIFICATION_PREFS);
    expect(parseNotificationPrefs("{invalid")).toEqual(
      DEFAULT_NOTIFICATION_PREFS,
    );

    const store = new Map<string, string>();
    vi.stubGlobal("localStorage", {
      getItem: (k: string) => store.get(k) ?? null,
      setItem: (k: string, v: string) => store.set(k, v),
      removeItem: (k: string) => store.delete(k),
    });

    const customNotif = {
      ...DEFAULT_NOTIFICATION_PREFS,
      dailyDigest: true,
      quietHoursEnabled: true,
    };
    saveNotificationPrefsToStorage(customNotif);
    expect(store.has(NOTIFICATION_PREFS_STORAGE_KEY)).toBe(true);
    expect(loadNotificationPrefsFromStorage()).toEqual(customNotif);

    clearNotificationPrefsStorage();
    expect(loadNotificationPrefsFromStorage()).toEqual(
      DEFAULT_NOTIFICATION_PREFS,
    );
  });
});
