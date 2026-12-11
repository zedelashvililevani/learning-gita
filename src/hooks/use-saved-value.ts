import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useRef, useState } from "react";

export function useSavedValue<T>(key: string, initialValue: T) {
  const [value, setValue] = useState<T | null>(null);
  const [loadFailed, setLoadFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);
  const writeInProgress = useRef(false);

  useEffect(() => {
    let active = true;

    async function load() {
      try {
        const stored = await AsyncStorage.getItem(key);
        console.log(key, stored);
        if (active)
          setValue(stored === null ? initialValue : (JSON.parse(stored) as T));
      } catch {
        if (active) setLoadFailed(true);
      }
    }

    void load();
    return () => {
      active = false;
    };
  }, [key, initialValue, attempt]);

  function retry() {
    setLoadFailed(false);
    setAttempt((current) => current + 1);
  }

  async function save(nextValue: T) {
    if (value === null || writeInProgress.current) return false;

    writeInProgress.current = true;
    setSaving(true);
    try {
      await AsyncStorage.setItem(key, JSON.stringify(nextValue));
      setValue(nextValue);
      return true;
    } finally {
      writeInProgress.current = false;
      setSaving(false);
    }
  }

  return { value, loadFailed, retry, saving, save };
}
