# Phase 4: Offline

## Built

- `src/offline/offline-api.ts`: cache (`taskflow.cache.*`), persisted queue (`taskflow.queue`), temporary negative ids for tasks created offline, ordered replay, id rewriting for later edits to such tasks.
- `src/hooks/use-sync.ts`: live status and automatic retry. `OfflineBanner` in `src/ui/components.tsx`.
- The board reloads when a sync pass finishes.

## Rules

| Situation                           | Result                                          |
| ----------------------------------- | ----------------------------------------------- |
| Server unreachable, 5xx, 408, 429   | Change kept in the queue, retried later         |
| Server rejects (404, 403, 422...)   | Change dropped, counted in the banner           |
| Task deleted while still only local | Create and its edits are removed from the queue |
| Sign out / change server            | Cache and queue cleared                         |
