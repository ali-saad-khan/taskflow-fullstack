# Setup

## Requirements

- Node.js 22.13 or newer (`nvm use` reads `.nvmrc`).
- The Expo Go app on an Android phone on the same Wi-Fi as your computer.
- For Server mode later: the Laravel API from `../api` (PHP 8.2+, `pdo_sqlite`).

## Run the app

```bash
cd mobile
nvm use
npm install
npx expo start      # scan the QR code with Expo Go
```

If the phone cannot reach the computer, try `npx expo start --tunnel`.

## Quality checks

```bash
npm run format:check
npm run lint
npm run typecheck
npm test
npx expo-doctor
```

The same checks run in GitHub Actions (job `mobile`).

## Adding dependencies

Use `npx expo install <package>` so Expo picks versions compatible with the installed SDK. Before using an Expo API, read the docs for the installed SDK (58): https://docs.expo.dev/versions/v58.0.0/
