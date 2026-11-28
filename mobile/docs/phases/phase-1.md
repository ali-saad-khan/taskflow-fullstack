# Phase 1: API layer

Roadmap entry: [../PLAN.md](../PLAN.md). Decisions D7 to D9 are in [../DECISIONS.md](../DECISIONS.md).

## Goal

Everything the screens will need to talk to TaskFlow, with no UI yet: typed models, the `Api` interface, a real HTTP adapter, an in-app demo backend, the board logic, and one shared contract that proves both adapters.

## What was built

1. [x] Models and vocabulary (`src/board/types.ts`): `Task`, `Project`, `User`, inputs, statuses, priorities.
2. [x] `Api` interface and `ApiError` (Laravel error envelope) with an async `hasSession`.
3. [x] Token and storage interfaces with memory and device implementations (`expo-secure-store`, `expo-sqlite/kv-store`).
4. [x] HTTP adapter: Bearer token, `{ data }` unwrapping, error mapping, 15 s timeout, 204 and non-JSON handling.
5. [x] Demo (mock) adapter ported from the web app: same validation, status codes and reorder rules, persisted in an async store.
6. [x] Board logic and reducer ported unchanged: `applyMove`, `normalize`, `dueState`, optimistic move, rollback.
7. [x] `createApi({ mode: "demo" | "server" })` factory.
8. [x] The shared contract suite, run against the demo adapter **and against a real Laravel server**.
9. [x] CI job `mobile-live-contract`: starts the API on SQLite and runs the contract through the mobile HTTP adapter.
10. [x] One small API change: `AUTH_RATE_LIMIT` (default 10) so the live run is not throttled.

## How it is tested

- 37 Jest tests: contract on the demo adapter (11), demo specifics (5), HTTP adapter with a stubbed fetch (5), factory (2), board logic and reducer (12), vocabulary (3).
- Live: `LIVE_API_URL=http://127.0.0.1:8000/api/v1 npm run test:live` runs the same 12 contract tests against Laravel. Run it on a fresh database (`php artisan migrate:fresh --seed`), because the contract registers users.
- The API's own 36 tests still pass.

## Done when

The contract passes on both adapters, locally and in CI. Verified locally: 12 of 12 against Laravel 12.

## Notes

- Inside jest-expo, the global `fetch` is Expo's native-backed polyfill and cannot reach a server from Node, so the live test uses a small `node:http` shim (`tests/live/node-fetch.ts`). On the phone the real `fetch` is used.
