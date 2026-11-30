import { columnOf } from "./logic";
import type { Task, TaskStatus } from "./types";

/** Index of the task inside its column after moving one step up (-1) or down (+1), or null at an edge. */
export function stepPosition(tasks: Task[], id: number, direction: -1 | 1): number | null {
  const task = tasks.find((t) => t.id === id);
  if (!task) return null;
  const column = columnOf(tasks, task.status);
  const index = column.findIndex((t) => t.id === id);
  const next = index + direction;
  return next < 0 || next >= column.length ? null : next;
}

/** Position that appends a task to the end of `status` (the index among the other tasks). */
export function endPosition(tasks: Task[], id: number, status: TaskStatus): number {
  return columnOf(tasks, status).filter((t) => t.id !== id).length;
}
