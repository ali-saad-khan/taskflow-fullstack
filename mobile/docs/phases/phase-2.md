# Phase 2: Session and projects

## Built

- `src/session/`: server URL normalisation and connection test, config/user cache, session reducer.
- `src/state/app.tsx`: `AppProvider`, `useApp`, `useApi`, `withApi`.
- Screens: connect, login, register, projects list, project form (create/edit), project placeholder (board arrives in Phase 3).
- Tests: URL normalisation, session reducer, error mapping (16 new, 53 total).

## Behaviour

- First launch: choose demo mode or enter a server URL and test it (expects the API's 401 `unauthenticated` response from `/auth/me`).
- A 401 from any call signs the user out. Offline start shows the cached user.

## Verified

Emulator run against a real local Laravel API plus demo mode; see PROGRESS.md.
