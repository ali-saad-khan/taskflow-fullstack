# Progress

Newest first.

## Status board

| Phase                  | State               |
| ---------------------- | ------------------- |
| 0 Foundation           | Merged              |
| 1 API layer            | Merged              |
| 2 Session and projects | Merged              |
| 3 Board                | In review (PR open) |
| 4 Offline              | Not started         |
| 5 Polish and release   | Not started         |
| 6 Optional             | Not started         |

## Log

### Phase 3: Board

- Project screen is now a board: tabs for To do / In progress / Done with counts, task cards (priority, due date with overdue/today), create and edit form, delete with a 5 second Undo, and three ways to reorder without dragging: Up, Down and a "Move to…" sheet (D12).
- Moves are optimistic and use the existing `applyMove`/reducer; on a server error the board is restored from a snapshot, a message is shown and the board reloads.
- **Verified on the emulator (demo mode):** reorder, move across columns, delete and undo, create, edit form pre-fill. **Found and fixed:** the board did not refresh after the task form closed (now reloads on focus).
- **Not yet verified:** the same flows against the real Laravel API on the emulator (the shared contract covers the task endpoints in CI).
- **Next:** Phase 4 (offline cache and queued writes).

### Phase 2: Session and projects

- Connect screen (demo or your own server, with a connection test), sign in, register, sign out, and project list/create/edit/delete. Session state is a small reducer; the token lives in secure storage; a 401 signs the user out (details in [phases/phase-2.md](phases/phase-2.md)).
- **Verified on an Android emulator** against the real Laravel API: connect, test connection, sign in, list seeded projects, create a project (it appears on the server). Demo mode and "Change server" were also checked after fixing a render error (D11).
- **Found and fixed:** screens could render with no backend selected after "Change server"; the `withApi` wrapper now guards that.
- **Verified:** 53 Jest tests, format, lint, type-check.
- **Next:** Phase 3 (board).

### Phase 1: API layer

- Ported the web app's typed `Api` interface, HTTP adapter, demo (mock) adapter, board logic, reducer and the shared contract suite to mobile (details in [phases/phase-1.md](phases/phase-1.md)). Differences: async `hasSession` and async stores (D7), SQLite key-value storage for demo data (D8).
- **Result worth noting:** the shared contract passes against the real Laravel API through the mobile HTTP adapter (12 of 12), locally and in a new CI job (D9). The API's 36 tests still pass.
- Small API change: configurable login throttle (`AUTH_RATE_LIMIT`, default unchanged at 10).
- **Verified:** 37 Jest tests, format, lint, type-check; live contract 12/12; API tests 36/36.
- **Next:** Phase 2 (server settings, sign in and register, projects).

### Phase 0: Foundation

- Added `mobile/` with Expo SDK 58, TypeScript (strict) and Expo Router; renamed to TaskFlow Mobile (`com.saadalikhan.taskflowmobile`); removed the template demo screens.
- Jest (`jest-expo`), ESLint (`eslint-config-expo`), Prettier and `.nvmrc` (Node 22), plus a `mobile` job in the repo's GitHub Actions workflow.
- First shared vocabulary (`src/board/types.ts`) with a test, a placeholder home screen, and generated icons (three Kanban columns, `scripts/generate-icons.py`).
- Wrote the plan and decisions.
- **Found and fixed:** the repository's `api` CI job had never run. Its first run failed twice: the locked Symfony 8 packages need PHP 8.4 (CI used 8.3), and PHPUnit's `tests/Unit` directory was not tracked in git because it was empty. Both fixed; all three jobs (`api`, `web`, `mobile`) are green. Note for later: `composer.json` says PHP `^8.2` but the lock file effectively needs 8.4.
- **Next:** Phase 1 (API layer: types, adapters, contract suite, board logic).
