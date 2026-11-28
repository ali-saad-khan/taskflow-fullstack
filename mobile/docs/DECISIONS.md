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
