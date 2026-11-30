import { useFocusEffect } from "expo-router";
import { useCallback, useState } from "react";

import type { Project } from "@/board/types";
import { useApi, useApp } from "@/state/app";
import { toFormError } from "@/ui/errors";

interface State {
  phase: "loading" | "ready" | "error";
  projects: Project[];
  error: string | null;
  refreshing: boolean;
}

/** Loads the project list when the screen gains focus, and on pull-to-refresh. */
export function useProjects() {
  const api = useApi();
  const { guard } = useApp();
  const [state, setState] = useState<State>({
    phase: "loading",
    projects: [],
    error: null,
    refreshing: false,
  });

  const load = useCallback(
    async (refreshing = false) => {
      setState((s) => ({
        ...s,
        refreshing,
        phase: s.projects.length || refreshing ? s.phase : "loading",
      }));
      try {
        const projects = await guard(api.projects.list());
        setState({ phase: "ready", projects, error: null, refreshing: false });
      } catch (e) {
        setState((s) => ({
          ...s,
          phase: s.projects.length ? "ready" : "error",
          error: toFormError(e).message,
          refreshing: false,
        }));
      }
    },
    [api, guard],
  );

  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  return { ...state, reload: () => load(true), retry: () => load(false) };
}
