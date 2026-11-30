# TaskFlow Mobile

React Native (Expo) client for the TaskFlow Kanban API in [`../api`](../api). It works in two ways:

- **Demo mode:** everything runs on the phone with sample projects. No server, no account.
- **Server mode:** point it at your own TaskFlow Laravel API. Boards are cached and task changes made offline are queued and synced later.

| Connect                                  | Projects                                   | Board                                | Task form                                    | Offline                                  |
| ---------------------------------------- | ------------------------------------------ | ------------------------------------ | -------------------------------------------- | ---------------------------------------- |
| ![Connect](docs/screenshots/connect.png) | ![Projects](docs/screenshots/projects.png) | ![Board](docs/screenshots/board.png) | ![Task form](docs/screenshots/task-form.png) | ![Offline](docs/screenshots/offline.png) |

## Features

- Sign in, register and sign out; the bearer token is kept in the Android keystore (`expo-secure-store`).
- Projects: list, create, edit, delete.
- Board: To do / In progress / Done tabs, task create and edit (priority, due date, column), delete with Undo.
- Reordering without drag and drop: Up, Down and a "Move to…" dialog (44 dp targets, labelled for screen readers). Moves are optimistic and roll back if the server rejects them.
- Offline: cached reads, queued writes with ordered replay, an offline banner, "Waiting to sync" badges, automatic retry. See [D13](docs/DECISIONS.md).
- Light and dark theme that follows the system setting.

## Install on an Android phone

1. Download `taskflow-mobile-1.0.0.apk` from the [latest release](https://github.com/ali-saad-khan/taskflow-fullstack/releases).
2. Open it on the phone and allow "install unknown apps" for your browser or file manager when asked.
3. Open **TaskFlow Mobile** and tap **Start the demo**.

The APK is signed with the author's own key and contains arm64 and x86_64 code (every current phone and emulator).

To use a real server, run the API (`../api`, `php artisan serve --host=0.0.0.0`) on the same Wi-Fi and enter `192.168.x.x:8000` on the Connect screen. Plain HTTP is allowed for this local use and the app warns about it.

## Run from source

```bash
nvm use            # Node 22
npm install
npx expo start     # scan the QR code with Expo Go on your phone
```

Checks: `npm run lint`, `npm run typecheck`, `npm test` (66 tests), `npm run format:check`. The shared API contract also runs against a real Laravel API: `npm run test:live` (see [SETUP](docs/SETUP.md)); CI runs it as the `mobile-live-contract` job.

## Docs

| Doc                                      | What it covers                                   |
| ---------------------------------------- | ------------------------------------------------ |
| [docs/CASE-STUDY.md](docs/CASE-STUDY.md) | What was built, the hard parts, what was learned |
| [docs/PLAN.md](docs/PLAN.md)             | Scope, architecture, phases, risks               |
| [docs/DECISIONS.md](docs/DECISIONS.md)   | Why each choice was made (D1 to D13)             |
| [docs/PROGRESS.md](docs/PROGRESS.md)     | Log, newest first                                |
| [docs/SETUP.md](docs/SETUP.md)           | How to run it and the checks                     |
| [docs/RELEASE.md](docs/RELEASE.md)       | How the signed APK is built                      |
