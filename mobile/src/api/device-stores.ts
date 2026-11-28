import * as SecureStore from "expo-secure-store";
import Storage from "expo-sqlite/kv-store";

import type { KeyValueStore, TokenStore } from "./stores";

const TOKEN_KEY = "taskflow.token";

/** The bearer token in the Android keystore (never in plain storage). */
export function createSecureTokenStore(): TokenStore {
  return {
    get: () => SecureStore.getItemAsync(TOKEN_KEY),
    set: (token) => SecureStore.setItemAsync(TOKEN_KEY, token),
    clear: () => SecureStore.deleteItemAsync(TOKEN_KEY),
  };
}

/** Demo-backend data in SQLite (a drop-in replacement for AsyncStorage). */
export function createSqliteKeyValueStore(): KeyValueStore {
  return {
    getItem: (k) => Storage.getItem(k),
    setItem: (k, v) => Storage.setItem(k, v),
    removeItem: (k) => Storage.removeItem(k),
  };
}
