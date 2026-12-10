"use client";

import { useCallback, useEffect, useMemo, useState } from "react";
import { useAutoDismissTimer } from "~/lib/hooks";
import {
  ACCESSIBILITY_PRESETS,
  applySettingsToDom,
  clearNotificationPrefsStorage,
  clearSettingsStorage,
  DEFAULT_NOTIFICATION_PREFS,
  DEFAULT_SETTINGS,
  loadFromStorage,
  loadNotificationPrefsFromStorage,
  resolveActivePreset,
  SAVED_FLASH_MS,
  saveNotificationPrefsToStorage,
  saveToStorage,
  type AccessibilityPresetId,
  type NotificationRoutingPrefs,
  type Settings,
} from "~/lib/settings-preferences";

export function useSettingsV2() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [notificationPrefs, setNotificationPrefs] =
    useState<NotificationRoutingPrefs>(DEFAULT_NOTIFICATION_PREFS);
  const [savedFlash, setSavedFlash] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { schedule } = useAutoDismissTimer();

  useEffect(() => {
    const stored = loadFromStorage();
    const storedNotif = loadNotificationPrefsFromStorage();
    setSettings(stored);
    setNotificationPrefs(storedNotif);
    applySettingsToDom(stored);
    setLoaded(true);
  }, []);

  const flashSaved = useCallback(() => {
    setSavedFlash(true);
    schedule(() => setSavedFlash(false), SAVED_FLASH_MS);
  }, [schedule]);

  const updateSetting = useCallback(
    <K extends keyof Settings>(key: K, value: Settings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: value };
        saveToStorage(next);
        applySettingsToDom(next);
        return next;
      });
      flashSaved();
    },
    [flashSaved],
  );

  const applyPreset = useCallback(
    (presetId: AccessibilityPresetId) => {
      const preset = ACCESSIBILITY_PRESETS.find((p) => p.id === presetId);
      if (!preset) return;
      setSettings((prev) => {
        const next: Settings = { ...prev, ...preset.settings };
        saveToStorage(next);
        applySettingsToDom(next);
        return next;
      });
      flashSaved();
    },
    [flashSaved],
  );

  const updateNotificationPref = useCallback(
    <K extends keyof NotificationRoutingPrefs>(
      key: K,
      value: NotificationRoutingPrefs[K],
    ) => {
      setNotificationPrefs((prev) => {
        const next = { ...prev, [key]: value };
        saveNotificationPrefsToStorage(next);
        return next;
      });
      flashSaved();
    },
    [flashSaved],
  );

  const resetAll = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    setNotificationPrefs(DEFAULT_NOTIFICATION_PREFS);
    clearSettingsStorage();
    clearNotificationPrefsStorage();
    applySettingsToDom(DEFAULT_SETTINGS);
    flashSaved();
  }, [flashSaved]);

  const activePreset = useMemo(
    () => resolveActivePreset(settings),
    [settings],
  );

  const isDefaultState = useMemo(
    () =>
      settings.fontSize === DEFAULT_SETTINGS.fontSize &&
      settings.contrast === DEFAULT_SETTINGS.contrast &&
      settings.reduceMotion === DEFAULT_SETTINGS.reduceMotion &&
      settings.notifications === DEFAULT_SETTINGS.notifications &&
      notificationPrefs.criticalAlerts ===
        DEFAULT_NOTIFICATION_PREFS.criticalAlerts &&
      notificationPrefs.quotaWarnings ===
        DEFAULT_NOTIFICATION_PREFS.quotaWarnings &&
      notificationPrefs.dailyDigest ===
        DEFAULT_NOTIFICATION_PREFS.dailyDigest &&
      notificationPrefs.quietHoursEnabled ===
        DEFAULT_NOTIFICATION_PREFS.quietHoursEnabled,
    [settings, notificationPrefs],
  );

  return {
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
  };
}
