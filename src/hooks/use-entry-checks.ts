import AsyncStorage from "@react-native-async-storage/async-storage";
import { useEffect, useState } from "react";

export function useEntryChecks(profileId?: string) {
  const key = profileId && "entry-checks:" + profileId;
  const [checked, setChecked] = useState<Set<string>>();
  const [error, setError] = useState("");
  const [attempt, setAttempt] = useState(0);
  const [saving, setSaving] = useState(false);

  useEffect(() => {
    if (!key) return;
    let active = true;
    AsyncStorage.getItem(key)
      .then((raw) => {
        if (!active) return;
        setError("");
        setChecked(new Set<string>(raw ? JSON.parse(raw) : []));
      })
      .catch(() => {
        if (active) setError("Could not load checkmarks.");
      });
    return () => { active = false; };
  }, [key, attempt]);

  async function toggle(id: string) {
    if (!key || !checked || saving) return;
    const next = new Set(checked);
    if (next.has(id)) next.delete(id);
    else next.add(id);
    setSaving(true);
    setError("");
    try {
      await AsyncStorage.setItem(key, JSON.stringify([...next]));
      setChecked(next);
    } catch {
      setError("Could not save this checkmark. Try again.");
    } finally {
      setSaving(false);
    }
  }

  return { checked, toggle, disabled: !checked || saving, error, retry: () => setAttempt(n => n + 1) };
}
