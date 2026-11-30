import { createSecureTokenStore, createSqliteKeyValueStore } from "./device-stores";
import { createHttpAdapter } from "./http";
import { createMockAdapter } from "./mock";
import { createOfflineApi } from "@/offline/offline-api";
import type { KeyValueStore, TokenStore } from "./stores";
import type { Api } from "./types";

export { ApiError } from "./types";
export type { Api } from "./types";
export { DEMO_CREDENTIALS } from "./demo";

export type ApiConfig = { mode: "demo" } | { mode: "server"; baseUrl: string };

export interface ApiDeps {
  tokens?: TokenStore;
  storage?: KeyValueStore;
  fetchImpl?: typeof fetch;
}

/**
 * Demo mode runs entirely inside the app on the mock adapter. Server mode talks to a real Laravel
 * API at `baseUrl` (e.g. http://192.168.1.10:8000/api/v1). Dependencies default to the phone's
 * secure storage and SQLite; tests inject in-memory ones.
 */
export function createApi(config: ApiConfig, deps: ApiDeps = {}): Api {
  if (config.mode === "demo") {
    return createMockAdapter({ storage: deps.storage ?? createSqliteKeyValueStore() });
  }
  const http = createHttpAdapter({
    baseUrl: config.baseUrl,
    tokens: deps.tokens ?? createSecureTokenStore(),
    fetchImpl: deps.fetchImpl,
  });
  return createOfflineApi(http, { storage: deps.storage ?? createSqliteKeyValueStore() });
}
