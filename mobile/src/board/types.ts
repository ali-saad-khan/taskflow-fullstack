/** Task vocabulary shared with the Laravel API (`/api/v1`) and the web app. */
export const STATUSES = ["todo", "doing", "done"] as const;
export type TaskStatus = (typeof STATUSES)[number];

export const PRIORITIES = ["low", "medium", "high"] as const;
export type TaskPriority = (typeof PRIORITIES)[number];
