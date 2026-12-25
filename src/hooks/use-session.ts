import { auth } from "@/lib/auth";
import { useEffect, useState, useSyncExternalStore } from "react";

export function useSession() {
  const session = useSyncExternalStore(
    auth.subscribe,
    auth.snapshot,
    () => undefined,
  );
  const [failed, setFailed] = useState(false);
  const [attempt, setAttempt] = useState(0);

  useEffect(() => {
    let active = true;
    auth
      .restore()
      .then((result) => {
        if (active) setFailed(result === false);
      })
      .catch(() => {
        // console.log('[auth] Could not restore session');
        if (active) setFailed(true);
      });
    return () => {
      active = false;
    };
  }, [attempt]);

  return {
    session,
    failed: failed && session === undefined,
    retry: () => setAttempt((value) => value + 1),
  };
}
