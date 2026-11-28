import type { Task } from "@/board/types";

export function makeTask(overrides: Partial<Task> = {}): Task {
  return {
    id: 1,
    project_id: 1,
    title: "Task",
    description: null,
    status: "todo",
    priority: "medium",
    due_date: null,
    position: 0,
    created_at: "2030-01-01T00:00:00.000Z",
    updated_at: "2030-01-01T00:00:00.000Z",
    ...overrides,
  };
}
