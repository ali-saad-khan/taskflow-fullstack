import { useCallback, useEffect, useSyncExternalStore } from "react";
import { AppState } from "react-native";

import type { SyncStatus } from "@/api/types";
import { useApp } from "@/state/app";

const IDLE: SyncStatus = { online: true, pending: 0, pendingTaskIds: [], syncRuns: 0, dropped: 0 };
const RETRY_MS = 20000;

/** Live offline status for banners and badges. Always idle in demo mode (no offline layer). */
export function useSyncStatus(): SyncStatus {
  const { api } = useApp();
  const offline = api?.offline;
  const subscribe = useCallback(
    (listener: () => void) => (offline ? offline.subscribe(listener) : () => undefined),
    [offline],
  );
  return useSyncExternalStore(subscribe, () => (offline ? offline.status() : IDLE));
}

/** Keeps retrying queued changes: on app foreground and every 20 s while something is waiting. */
export function useAutoSync() {
  const { api } = useApp();
  const offline = api?.offline;

  useEffect(() => {
    if (!offline) return;
    const run = () => {
      if (offline.status().pending > 0) void offline.flush().catch(() => undefined);
    };
    const sub = AppState.addEventListener("change", (s) => s === "active" && run());
    const timer = setInterval(run, RETRY_MS);
    run();
    return () => {
      sub.remove();
      clearInterval(timer);
    };
  }, [offline]);
}
