"use client";

import { useCallback, useEffect, useState } from "react";
import { useAutoDismissTimer } from "~/lib/hooks";
import {
  applySettingsToDom,
  clearSettingsStorage,
  DEFAULT_SETTINGS,
  loadFromStorage,
  SAVED_FLASH_MS,
  saveToStorage,
  type Settings,
} from "~/lib/settings-preferences";

export function useSettings() {
  const [settings, setSettings] = useState<Settings>(DEFAULT_SETTINGS);
  const [savedFlash, setSavedFlash] = useState(false);
  const [loaded, setLoaded] = useState(false);
  const { schedule } = useAutoDismissTimer();

  useEffect(() => {
    const stored = loadFromStorage();
    setSettings(stored);
    applySettingsToDom(stored);
    setLoaded(true);
  }, []);

  const update = useCallback(
    <K extends keyof Settings>(key: K, value: Settings[K]) => {
      setSettings((prev) => {
        const next = { ...prev, [key]: value };
        applySettingsToDom(next);
        return next;
      });
    },
    [],
  );

  const save = useCallback(
    (s: Settings) => {
      saveToStorage(s);
      applySettingsToDom(s);
      setSavedFlash(true);
      schedule(() => setSavedFlash(false), SAVED_FLASH_MS);
    },
    [schedule],
  );

  const reset = useCallback(() => {
    setSettings(DEFAULT_SETTINGS);
    clearSettingsStorage();
    applySettingsToDom(DEFAULT_SETTINGS);
  }, []);

  return { settings, update, save, reset, savedFlash, loaded };
}
