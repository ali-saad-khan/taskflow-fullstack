# Progress

Newest first.

## Status board

| Phase                  | State               |
| ---------------------- | ------------------- |
| 0 Foundation           | In review (PR open) |
| 1 API layer            | Not started         |
| 2 Session and projects | Not started         |
| 3 Board                | Not started         |
| 4 Offline              | Not started         |
| 5 Polish and release   | Not started         |
| 6 Optional             | Not started         |

## Log

### Phase 0: Foundation

- Added `mobile/` with Expo SDK 58, TypeScript (strict) and Expo Router; renamed to TaskFlow Mobile (`com.saadalikhan.taskflowmobile`); removed the template demo screens.
- Jest (`jest-expo`), ESLint (`eslint-config-expo`), Prettier and `.nvmrc` (Node 22), plus a `mobile` job in the repo's GitHub Actions workflow.
- First shared vocabulary (`src/board/types.ts`) with a test, a placeholder home screen, and generated icons (three Kanban columns, `scripts/generate-icons.py`).
- Wrote the plan and decisions.
- **Next:** Phase 1 (API layer: types, adapters, contract suite, board logic).
