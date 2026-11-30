# Case study: TaskFlow Mobile

## The goal

TaskFlow already had a tested Laravel API and a React web app. The goal was a native-feeling Android client that reuses the same API contract, works with no server at all (so anyone can try the APK), and keeps working when the connection drops.

## What was built

An Expo (React Native, TypeScript strict) app with demo and server modes, sign in, projects, a tabbed Kanban board, task create and edit, accessible reordering, delete with undo, and an offline layer. 66 unit tests, a contract suite that also runs against the real Laravel API in CI, and a signed release APK.

## Decisions that mattered

- **One interface, three backends.** The screens only see an `Api` interface. The demo backend (in-app), the HTTP adapter and the offline wrapper all implement it, so the same contract tests prove all of them and no screen knows which one it is using (D3, D4, D13).
- **Prove the client against the real API.** A CI job starts Laravel on SQLite and runs the shared contract through the mobile HTTP adapter, so a drift between the API and the app fails the build (D9).
- **Buttons before drag and drop.** Up, Down and "Move to…" are reachable with a screen reader and easy to test; dragging stays an optional extra (D6, D12).
- **Offline as a decorator.** Cached reads plus a persisted queue of task writes, replayed in order. A change the server rejects is dropped (server wins); a server error or lost connection keeps it queued (D13).

## Problems found along the way

- The repository's API CI job had never run: it needed PHP 8.4 and an untracked empty test directory. Fixed in phase 0.
- The Jest environment's `fetch` could not reach a real server, so the live contract test uses a small `node:http` shim.
- Testing in Expo Go hid a release-only problem: Android blocks plain HTTP in a built app, so `usesCleartextTraffic` had to be enabled explicitly, with an in-app warning.
- The first offline version treated an HTTP 500 as "rejected" and discarded queued changes. Caught while testing against the real API with the server stopped; fixed and covered by a test.
- Switching server after signing in rendered a screen with no backend; a small `withApi` wrapper fixed it for every screen.

## Honest limits

- Offline covers task changes only; project changes and sign in need the network.
- Conflicts are last-write-wins; there is no merge UI.
- Plain HTTP is allowed for local servers; use HTTPS for anything else.
- Android only; the iOS target was not built or tested.
- Reordering is button based, not drag and drop.

## Stack

Expo SDK 58, React Native 0.88, Expo Router, TypeScript, expo-secure-store, expo-sqlite, Jest (jest-expo), ESLint, Prettier, GitHub Actions; Laravel 12 + Sanctum on the other end.
