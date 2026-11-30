import type { KeyValueStore } from "@/api/stores";
import { ApiError, type Api, type OfflineControl, type SyncStatus } from "@/api/types";
import { applyMove, columnOf, normalize } from "@/board/logic";
import type { MoveInput, Project, Task, TaskInput } from "@/board/types";

/**
 * Wraps the real API with a cache and a write queue so the app keeps working without a connection.
 *
 * - Reads: try the server, remember the result; when the server cannot be reached, serve the cache.
 * - Task writes (create, update, move, delete): applied to the cache immediately; when the server
 *   cannot be reached they are queued and replayed in order later.
 * - Conflicts: a change the server rejects (404, 403, 422...) is dropped, so the server's version
 *   wins; otherwise the last write wins because changes are replayed in the order they were made.
 * - Project changes and sign in need the network and are not queued.
 */

const PROJECTS_KEY = "taskflow.cache.projects";
const TASKS_KEY = (projectId: number) => `taskflow.cache.tasks.${projectId}`;
const QUEUE_KEY = "taskflow.queue";
const TEMP_KEY = "taskflow.queue.temp";

type Op =
  | { kind: "create"; tempId: number; projectId: number; input: TaskInput }
  | { kind: "update"; id: number; projectId: number; input: Partial<TaskInput> }
  | { kind: "move"; id: number; projectId: number; input: MoveInput }
  | { kind: "remove"; id: number; projectId: number };

export interface OfflineOptions {
  storage: KeyValueStore;
  now?: () => Date;
}

/** The server could not be reached or is struggling: keep the change and try again later. */
const isNetwork = (e: unknown) =>
  e instanceof ApiError &&
  (e.status === 0 || e.status >= 500 || e.status === 408 || e.status === 429);

export function createOfflineApi(inner: Api, options: OfflineOptions): Api {
  const { storage } = options;
  const now = options.now ?? (() => new Date());

  let queue: Op[] | null = null;
  let tempSeq: number | null = null;
  let online = true;
  let syncRuns = 0;
  let dropped = 0;
  const listeners = new Set<() => void>();
  let snapshot: SyncStatus = { online, pending: 0, pendingTaskIds: [], syncRuns, dropped };

  const readJson = async <T>(key: string, fallback: T): Promise<T> => {
    const raw = await storage.getItem(key);
    if (!raw) return fallback;
    try {
      return JSON.parse(raw) as T;
    } catch {
      return fallback;
    }
  };
  const writeJson = (key: string, value: unknown) => storage.setItem(key, JSON.stringify(value));

  const taskIdOf = (op: Op) => (op.kind === "create" ? op.tempId : op.id);

  const publish = () => {
    const ids = [...new Set((queue ?? []).map(taskIdOf))];
    const next: SyncStatus = {
      online,
      pending: (queue ?? []).length,
      pendingTaskIds: ids,
      syncRuns,
      dropped,
    };
    const same =
      next.online === snapshot.online &&
      next.pending === snapshot.pending &&
      next.syncRuns === snapshot.syncRuns &&
      next.dropped === snapshot.dropped &&
      next.pendingTaskIds.join() === snapshot.pendingTaskIds.join();
    if (same) return;
    snapshot = next;
    listeners.forEach((l) => l());
  };

  const loadQueue = async (): Promise<Op[]> => {
    if (queue === null) {
      queue = await readJson<Op[]>(QUEUE_KEY, []);
      publish();
    }
    return queue;
  };
  const saveQueue = async (next: Op[]) => {
    queue = next;
    await writeJson(QUEUE_KEY, next);
    publish();
  };
  const nextTempId = async (): Promise<number> => {
    if (tempSeq === null) tempSeq = await readJson<number>(TEMP_KEY, 0);
    tempSeq -= 1;
    await writeJson(TEMP_KEY, tempSeq);
    return tempSeq;
  };

  const setOnline = (value: boolean) => {
    online = value;
    publish();
  };

  const readTasks = (projectId: number) => readJson<Task[]>(TASKS_KEY(projectId), []);
  const writeTasks = (projectId: number, tasks: Task[]) => writeJson(TASKS_KEY(projectId), tasks);

  // ---- local application of a change to the cached board ---------------------------------------

  const applyLocal = (tasks: Task[], op: Op): Task[] => {
    const stamp = now().toISOString();
    switch (op.kind) {
      case "create": {
        const status = op.input.status ?? "todo";
        const task: Task = {
          id: op.tempId,
          project_id: op.projectId,
          title: op.input.title,
          description: op.input.description ?? null,
          status,
          priority: op.input.priority ?? "medium",
          due_date: op.input.due_date ?? null,
          position: columnOf(tasks, status).length,
          created_at: stamp,
          updated_at: stamp,
        };
        return normalize([...tasks, task]);
      }
      case "update": {
        const existing = tasks.find((t) => t.id === op.id);
        if (!existing) return tasks;
        const { status, ...rest } = op.input;
        let next = tasks.map((t) => (t.id === op.id ? { ...t, ...rest, updated_at: stamp } : t));
        if (status && status !== existing.status) {
          next = applyMove(next, op.id, status, columnOf(next, status).length);
        }
        return next;
      }
      case "move":
        return applyMove(tasks, op.id, op.input.status, op.input.position);
      case "remove":
        return normalize(tasks.filter((t) => t.id !== op.id));
    }
  };

  const cacheApply = async (op: Op) => {
    await writeTasks(op.projectId, applyLocal(await readTasks(op.projectId), op));
  };

  /** Put the server's version of a task into the cached board. */
  const cacheServerTask = async (task: Task, replaceId?: number) => {
    const tasks = await readTasks(task.project_id);
    const id = replaceId ?? task.id;
    const exists = tasks.some((t) => t.id === id);
    await writeTasks(
      task.project_id,
      exists ? tasks.map((t) => (t.id === id ? task : t)) : [...tasks, task],
    );
  };

  // ---- queue -----------------------------------------------------------------------------------

  const enqueue = async (op: Op) => {
    const current = await loadQueue();
    if (op.kind === "remove" && op.id < 0) {
      // Deleting a task that was created offline and never sent: forget it entirely.
      await saveQueue(current.filter((o) => taskIdOf(o) !== op.id));
      await cacheApply(op);
      return;
    }
    await cacheApply(op);
    await saveQueue([...current, op]);
  };

  let flushing: Promise<void> | null = null;

  const runFlush = async () => {
    const ids = new Map<number, number>(); // temp id -> real id
    const resolve = (id: number) => ids.get(id) ?? id;
    let current = await loadQueue();
    let rejected = 0;
    let reachedServer = false;

    while (current.length > 0) {
      const op = current[0]!;
      try {
        if (op.kind === "create") {
          const created = await inner.tasks.create(op.projectId, op.input);
          ids.set(op.tempId, created.id);
          await cacheServerTask(created, op.tempId);
          // later queued ops in this run refer to the temporary id: rewrite them
          current = current.map((o) =>
            o !== op && taskIdOf(o) === op.tempId && o.kind !== "create"
              ? ({ ...o, id: created.id } as Op)
              : o,
          );
        } else if (op.kind === "update") {
          await cacheServerTask(await inner.tasks.update(resolve(op.id), op.input));
        } else if (op.kind === "move") {
          await cacheServerTask(await inner.tasks.move(resolve(op.id), op.input));
        } else {
          await inner.tasks.remove(resolve(op.id));
        }
        reachedServer = true;
      } catch (e) {
        if (isNetwork(e)) {
          setOnline(false);
          await saveQueue(current);
          return;
        }
        if (!(e instanceof ApiError)) throw e;
        reachedServer = true;
        rejected += 1; // server wins: drop this change
      }
      current = current.slice(1);
      await saveQueue(current);
    }
    if (reachedServer) setOnline(true);
    dropped = rejected;
    syncRuns += 1;
    publish();
  };

  const flush = (): Promise<void> => {
    if (!flushing) {
      flushing = runFlush().finally(() => {
        flushing = null;
      });
    }
    return flushing;
  };

  /** Run a network call; on an unreachable server fall back to `offline`. */
  const withFallback = async <T>(
    call: () => Promise<T>,
    fallback: () => Promise<T>,
  ): Promise<T> => {
    try {
      const result = await call();
      setOnline(true);
      return result;
    } catch (e) {
      if (!isNetwork(e)) throw e;
      setOnline(false);
      return fallback();
    }
  };

  const write = async <T extends Task | void>(
    op: Op,
    send: () => Promise<T>,
    local: (tasks: Task[]) => T,
  ): Promise<T> => {
    const pending = await loadQueue();
    const queueIt = async (): Promise<T> => {
      await enqueue(op);
      return local(await readTasks(op.projectId));
    };
    if (pending.length > 0) {
      // Keep order: never jump ahead of queued changes. Try to catch up first.
      await flush();
      if ((await loadQueue()).length > 0) return queueIt();
    }
    return withFallback(async () => {
      const result = await send();
      if (result) await cacheServerTask(result as Task);
      else await cacheApply(op);
      return result;
    }, queueIt);
  };

  // ---- the Api --------------------------------------------------------------------------------

  const offline: OfflineControl = {
    status: () => snapshot,
    subscribe(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
    flush,
    async clear() {
      const keys = [QUEUE_KEY, TEMP_KEY, PROJECTS_KEY];
      const cached = await readJson<Project[]>(PROJECTS_KEY, []);
      for (const p of cached) keys.push(TASKS_KEY(p.id));
      await Promise.all(keys.map((k) => storage.removeItem(k)));
      queue = [];
      tempSeq = null;
      dropped = 0;
      publish();
    },
  };

  return {
    mode: inner.mode,
    offline,
    auth: inner.auth,
    projects: {
      list: () =>
        withFallback(
          async () => {
            const projects = await inner.projects.list();
            await writeJson(PROJECTS_KEY, projects);
            return projects;
          },
          async () => readJson<Project[]>(PROJECTS_KEY, []),
        ),
      get: (id) =>
        withFallback(
          () => inner.projects.get(id),
          async () => {
            const found = (await readJson<Project[]>(PROJECTS_KEY, [])).find((p) => p.id === id);
            if (!found) throw new ApiError(0, "network_error", "Could not reach the server.");
            return found;
          },
        ),
      create: inner.projects.create,
      update: inner.projects.update,
      remove: inner.projects.remove,
    },
    tasks: {
      async list(projectId) {
        if ((await loadQueue()).length > 0) await flush();
        return withFallback(
          async () => {
            const tasks = await inner.tasks.list(projectId);
            // Changes still waiting in the queue stay visible on top of the server's list.
            const waiting = (await loadQueue()).filter((o) => o.projectId === projectId);
            const merged = waiting.reduce(applyLocal, tasks);
            await writeTasks(projectId, merged);
            return merged;
          },
          () => readTasks(projectId),
        );
      },
      async create(projectId, input) {
        const tempId = await nextTempId();
        const op: Op = { kind: "create", tempId, projectId, input };
        return write(
          op,
          () => inner.tasks.create(projectId, input),
          (tasks) => tasks.find((t) => t.id === tempId)!,
        );
      },
      async update(id, input) {
        const projectId = await projectOf(id);
        return write(
          { kind: "update", id, projectId, input },
          () => inner.tasks.update(id, input),
          (tasks) => tasks.find((t) => t.id === id)!,
        );
      },
      async move(id, input) {
        const projectId = await projectOf(id);
        return write(
          { kind: "move", id, projectId, input },
          () => inner.tasks.move(id, input),
          (tasks) => tasks.find((t) => t.id === id)!,
        );
      },
      async remove(id) {
        const projectId = await projectOf(id);
        return write(
          { kind: "remove", id, projectId },
          () => inner.tasks.remove(id),
          () => undefined,
        );
      },
    },
  };

  /** Which project a cached task belongs to (the queue needs it to update the right board). */
  async function projectOf(taskId: number): Promise<number> {
    const projects = await readJson<Project[]>(PROJECTS_KEY, []);
    for (const p of projects) {
      if ((await readTasks(p.id)).some((t) => t.id === taskId)) return p.id;
    }
    throw new ApiError(404, "not_found", "Task not found.");
  }
}
