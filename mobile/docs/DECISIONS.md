# Decisions

Short records of choices, newest last.

## D1: A `mobile/` folder in the existing monorepo

**Why:** one repository then shows the API, the web app and the mobile app, and the mobile CI job can start the real Laravel API and test the client against it. **Trade-off:** the repo grows; each part keeps its own tooling and CI job.

## D2: React Native with Expo, TypeScript and Expo Router

**Why:** same TypeScript and React skills as the web app, fast device testing with Expo Go, and the same toolchain already used for Jamaat Tracker.

## D3: Reuse the web app's `Api` contract

**Why:** the web app already defines a typed `Api` interface, two adapters and a contract test suite. Porting them keeps behaviour identical across web and mobile, and the contract suite proves any adapter.

## D4: Demo mode and Server mode in one app

**Why:** the API is not deployed anywhere. Demo mode (mock adapter inside the app) lets anyone try the APK with no backend; Server mode lets a developer point the app at a real Laravel instance. A hosted demo API can be added later.

## D5: Token in secure storage

**Why:** a bearer token is a credential. `expo-secure-store` uses the Android keystore, unlike plain storage.

## D6: Accessible move controls before drag and drop

**Why:** a "Move to" sheet and up/down buttons work with screen readers and are simple to test; long-press drag is a later stretch goal.

## D7: `hasSession` is async on mobile

**Why:** the web `Api` reads `localStorage` synchronously. Phone secure storage is asynchronous, so the mobile interface returns a promise. Everything else in the interface is identical, so the shared contract still applies.

## D8: Demo data in SQLite through `expo-sqlite/kv-store`

**Why:** the demo backend needs durable key-value storage that works the same on a phone and in tests. The Expo SQLite key-value store is a drop-in for AsyncStorage and already ships with `expo-sqlite`, which Phase 4 needs anyway. Tests use an in-memory store behind the same `KeyValueStore` interface.

## D9: Prove the HTTP adapter against the real API, in CI

**Why:** the web README admits its HTTP adapter was never tested against a live server. The mobile job starts Laravel on SQLite and runs the shared contract through the real adapter, so a drift between the API and the client fails CI. **Trade-off:** one extra CI job (about a minute). The API's login throttle is configurable (`AUTH_RATE_LIMIT`, default 10) only so that this run is not rate limited.

## D10: Allow cleartext HTTP on Android

**Why:** Server mode is meant for a developer's own Laravel instance, usually `http://192.168.x.x` or `10.0.2.2` with no certificate. `usesCleartextTraffic` is enabled through `expo-build-properties`. **Trade-off:** the app can talk plain HTTP when the user types an `http://` URL; the Connect screen warns when the address is not HTTPS, and the demo mode never touches the network.

## D11: Screens receive the API through a `withApi` wrapper

**Why:** after "Change server" the API object is briefly null while screens are still mounted. Instead of null checks in every screen, `withApi(Screen)` renders nothing until a backend exists, so each screen can assume a non-null `api`.

## D12: One column at a time, buttons instead of drag

**Why:** three columns do not fit a phone width, so a tab bar shows one column and its count. Reordering uses Up/Down buttons and a "Move to…" dialog: 44 dp targets, labelled for screen readers, easy to test. Drag and drop stays a Phase 6 option. **Trade-off:** more taps than dragging.

## D13: Offline as a wrapper around the API, with a replay queue

**Why:** the screens only know the `Api` interface, so the cache and queue live in one decorator and the board code did not change. Only task writes are queued (the common, low-conflict case); project changes and sign in need the network. **Trade-offs:** signing out or changing server discards unsent changes; a task edited on two devices follows last-write-wins; a change to a task someone deleted is dropped (server wins) and the user sees a count of rejected changes.
