import { useFocusEffect } from "expo-router";
import { useCallback, useEffect, useReducer, useRef, useState } from "react";

import type { Api } from "@/api/types";
import { boardReducer, initialBoardState } from "@/board/reducer";
import { endPosition, stepPosition } from "@/board/moves";
import type { Task, TaskStatus } from "@/board/types";
import { useSyncStatus } from "@/hooks/use-sync";
import { useApi, useApp } from "@/state/app";
import { toFormError } from "@/ui/errors";

const UNDO_MS = 5000;

/** Board state for one project: optimistic moves with rollback, and delete with undo. */
export function useBoard(projectId: number) {
  const api: Api = useApi();
  const { guard } = useApp();
  const { syncRuns } = useSyncStatus();
  const [state, dispatch] = useReducer(boardReducer, initialBoardState);
  const [notice, setNotice] = useState<string | null>(null);
  const [undo, setUndo] = useState<Task | null>(null);
  const tasksRef = useRef<Task[]>([]);
  useEffect(() => {
    tasksRef.current = state.tasks;
  }, [state.tasks]);
  const pendingDelete = useRef<{ task: Task; timer: ReturnType<typeof setTimeout> } | null>(null);

  const load = useCallback(async () => {
    try {
      const tasks = await guard(api.tasks.list(projectId));
      dispatch({ type: "loaded", tasks });
    } catch (e) {
      dispatch({ type: "load_failed", error: toFormError(e).message ?? "Could not load tasks." });
    }
  }, [api, guard, projectId]);

  const commitDelete = useCallback(async () => {
    const p = pendingDelete.current;
    if (!p) return;
    clearTimeout(p.timer);
    pendingDelete.current = null;
    setUndo(null);
    try {
      await guard(api.tasks.remove(p.task.id));
    } catch (e) {
      setNotice(`Could not delete "${p.task.title}": ${toFormError(e).message}`);
      await load();
    }
  }, [api, guard, load]);

  // Reload whenever the board regains focus (e.g. after the task form closes).
  useFocusEffect(
    useCallback(() => {
      void load();
    }, [load]),
  );

  // A sync pass finished: show the server's version.
  useEffect(() => {
    if (syncRuns > 0) void load();
  }, [syncRuns, load]);

  // Flush a pending delete when leaving the screen.
  useEffect(() => {
    return () => {
      void commitDelete();
    };
  }, [commitDelete]);

  const move = useCallback(
    async (id: number, status: TaskStatus, position: number) => {
      const snapshot = tasksRef.current;
      setNotice(null);
      dispatch({ type: "move", id, status, position });
      try {
        await guard(api.tasks.move(id, { status, position }));
      } catch (e) {
        dispatch({ type: "rollback", tasks: snapshot });
        setNotice(`Move failed, restored the board. ${toFormError(e).message}`);
        void load();
      }
    },
    [api, guard, load],
  );

  const step = useCallback(
    (id: number, direction: -1 | 1) => {
      const next = stepPosition(tasksRef.current, id, direction);
      const task = tasksRef.current.find((t) => t.id === id);
      if (next !== null && task) void move(id, task.status, next);
    },
    [move],
  );

  const moveToColumn = useCallback(
    (id: number, status: TaskStatus) => {
      void move(id, status, endPosition(tasksRef.current, id, status));
    },
    [move],
  );

  const remove = useCallback(
    async (task: Task) => {
      await commitDelete(); // a second delete finalises the first
      dispatch({ type: "remove", id: task.id });
      setUndo(task);
      pendingDelete.current = {
        task,
        timer: setTimeout(() => void commitDelete(), UNDO_MS),
      };
    },
    [commitDelete],
  );

  const undoDelete = useCallback(() => {
    const p = pendingDelete.current;
    if (!p) return;
    clearTimeout(p.timer);
    pendingDelete.current = null;
    setUndo(null);
    dispatch({ type: "add_pending", task: p.task });
  }, []);

  return {
    ...state,
    notice,
    undo,
    reload: load,
    step,
    moveToColumn,
    remove,
    undoDelete,
    dismissNotice: () => setNotice(null),
  };
}
