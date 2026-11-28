# TaskFlow Mobile: plan

A React Native client for the existing **TaskFlow** Laravel API, so the portfolio shows one product across three layers: Laravel API, React web app and React Native mobile app.

## 1. Why this project

- It proves mobile skill on a **second, different kind of app**: Jamaat Tracker is local-only; TaskFlow Mobile is a client for a real authenticated API (tokens, validation errors, optimistic updates, offline behaviour).
- Most of the hard thinking already exists and is tested: a 15-endpoint API (36 PHPUnit tests), a typed `Api` interface with two adapters, a shared **contract test suite**, and pure board logic (`applyMove`) with optimistic move and rollback.
- It closes a gap the web README admits: the real `httpAdapter` is never tested against a live Laravel server. The mobile CI can do that.

## 2. What already exists (reuse, do not redo)

| Piece                                                                   | Where            | Reuse                               |
| ----------------------------------------------------------------------- | ---------------- | ----------------------------------- |
| Laravel 12 API, Sanctum tokens, `/api/v1` (auth, projects, tasks, move) | `api/`           | Unchanged                           |
| `Api` interface, `ApiError`, `httpAdapter`, `mockAdapter`               | `web/src/api/`   | Port to React Native                |
| Contract suite (`contract.ts`, ~170 lines)                              | `web/src/api/`   | Run against both adapters on mobile |
| `applyMove` and board reducer (optimistic + rollback)                   | `web/src/board/` | Port as-is (pure TypeScript)        |
| Error envelope `{ message, code, errors? }`, task fields, limits        | README           | Source of truth for types           |

## 3. Scope

**In (v1)**

- Sign in and register, token kept in secure storage, auto sign-in, sign out, handling of expired or revoked tokens.
- Projects: list, create, rename, delete.
- Board per project with three columns (To do, Doing, Done): create, edit, delete tasks; priority and due date; move a task between columns and reorder inside a column.
- **Demo mode** that runs fully inside the app on the mock adapter, plus a **Server mode** where the user enters their API URL.
- Offline: cached data, a visible offline banner, and queued writes that sync when the connection returns.
- Dark mode, accessibility labels, 48 dp touch targets.

**Out (v1)**

- Real-time sync, push notifications, assignees, comments, labels, file attachments, iOS build, store publishing.

## 4. Architecture

Monorepo, new folder `mobile/` beside `api/` and `web/`.

```
mobile/
  src/app/        Expo Router screens (thin)
  src/api/        types, ApiError, Api interface, httpAdapter, mockAdapter, contract suite
  src/board/      pure logic: applyMove, reducer, selectors
  src/offline/    cache (SQLite), write queue, sync engine
  src/session/    secure token store, server settings
  src/state/      providers (session, api, connectivity)
  src/ui/         components, theme, i18n-ready strings
  tests/          Jest, mirroring src/
```

Flow: screen -> hook -> board reducer (optimistic) -> `Api` -> http adapter -> Laravel, or mock adapter -> local storage. The UI never calls `fetch` directly.

### Key decisions

1. **Same `Api` contract as web.** One contract suite proves any adapter, mobile mock included, behaves like Laravel.
2. **Run the contract suite against the real API in CI.** The mobile workflow starts `php artisan serve` on SQLite and runs the suite through `httpAdapter`. This is new and fixes a documented gap.
3. **Two modes, one app.** Demo mode makes the APK usable by anyone with no backend; Server mode makes it a real client. Server URL is validated with a "Test connection" button.
4. **Token in `expo-secure-store`**, never in plain storage.
5. **Offline writes use a queue, not magic.** Each queued action is an ordered, replayable record; on replay a 404 or 403 drops the action and tells the user, other errors retry with backoff. Rule: server wins, last write wins within a task.
6. **Move without drag first.** Phase 3 ships accessible controls (a "Move to" sheet and up/down buttons); long-press drag is a stretch goal once the rest is solid.

## 5. Phases (one branch and one PR each, CI green before merge)

| Phase                  | Goal                                                                                                                                    | Done when                                                                          |
| ---------------------- | --------------------------------------------------------------------------------------------------------------------------------------- | ---------------------------------------------------------------------------------- |
| 0 Foundation           | `mobile/` Expo SDK 58 + TypeScript + Expo Router, Jest, lint, format, CI job, plan and decisions docs                                   | App opens on the phone; CI job green                                               |
| 1 API layer            | Types, `Api`, `ApiError`, `httpAdapter`, persistent `mockAdapter`, contract suite, `applyMove` and reducer ported                       | Contract suite passes on mock **and against a live Laravel in CI**                 |
| 2 Session and projects | Server settings and test connection, login, register, secure token, auto sign-in, project CRUD, pull-to-refresh, empty and error states | You can sign in to a real local API from the phone and manage projects             |
| 3 Board                | Three-column board, task create/edit/delete, priority and due date, move and reorder, optimistic update and rollback, undo on delete    | All task actions work on a real API and in demo mode                               |
| 4 Offline              | SQLite cache, offline banner, write queue and sync, pending badges, conflict rules                                                      | Airplane-mode edits sync correctly after reconnecting (tested with a fake network) |
| 5 Polish and release   | Dark mode, accessibility pass, haptics, icon and splash, signed APK, screenshots, README, case study                                    | Installable APK in a GitHub Release; portfolio, GitHub, LinkedIn and CV updated    |
| 6 Optional             | Live demo API on the free Oracle VM (HTTPS, closed registration, seeded user), drag to reorder                                          | Decide after Phase 5                                                               |

## 6. Testing strategy

- **Pure logic first** (`applyMove`, reducer, queue ordering, conflict rules): Jest, fast, run under several time zones where dates matter.
- **Contract suite** against the mock adapter, and against real Laravel in CI.
- **Component tests** with React Native Testing Library for the board and forms.
- **Manual device checklist** per phase, recorded in the progress log.
- Same gates as Jamaat Tracker: format, lint, type-check, tests on every PR.

## 7. Risks and mitigations

| Risk                                                          | Mitigation                                                                                         |
| ------------------------------------------------------------- | -------------------------------------------------------------------------------------------------- |
| The API is not deployed anywhere                              | Demo mode inside the app; Server mode for local or self-hosted; optional live API in Phase 6       |
| Android blocks plain `http://`                                | Allow cleartext only for local development through `expo-build-properties`; real servers use HTTPS |
| Phone cannot reach the laptop API                             | Use the laptop's LAN address, document `--host 0.0.0.0`, add Test connection with clear messages   |
| Auth throttle (10 per minute per IP)                          | Show the 429 message, no automatic retry loops on login                                            |
| Offline queue edge cases (dependent actions, deleted parents) | Keep the action set small, order strictly, test each rule, drop with a visible notice              |
| Rollback restoring a stale snapshot (known web limitation)    | Refetch the affected project on failure instead of restoring a whole snapshot                      |
| Scope creep                                                   | Anything outside section 3 goes to a "later" list                                                  |

## 8. Definition of done (every phase)

Merged by pull request; format, lint, type-check, tests green; progress log and decisions updated; checked on a real device.

## 9. Decisions (confirmed 28 Nov 2026)

1. **Where it lives:** `mobile/` inside `taskflow-fullstack`, so one repo shows API, web and mobile and CI can test mobile against the real API.
2. **Backend for the showcase:** Demo mode plus Server mode now; a live hosted API is decided after Phase 5.
3. **Offline scope:** cached reads plus queued writes for create, update, move and delete of tasks.
4. **App name:** "TaskFlow Mobile" (`com.saadalikhan.taskflowmobile`).
