import type { ApiConfig } from "@/api";
import type { KeyValueStore } from "@/api/stores";
import type { User } from "@/board/types";

const CONFIG_KEY = "taskflow.config.v1";
const USER_KEY = "taskflow.user.v1";

/** Which backend the app uses (demo or a server URL), remembered between launches. */
export async function loadConfig(store: KeyValueStore): Promise<ApiConfig | null> {
  try {
    const raw = await store.getItem(CONFIG_KEY);
    if (!raw) return null;
    const value = JSON.parse(raw) as Partial<ApiConfig> | null;
    if (value?.mode === "demo") return { mode: "demo" };
    if (value?.mode === "server" && typeof value.baseUrl === "string" && value.baseUrl !== "") {
      return { mode: "server", baseUrl: value.baseUrl };
    }
  } catch {
    /* unreadable: treat as not configured */
  }
  return null;
}

export async function saveConfig(store: KeyValueStore, config: ApiConfig | null): Promise<void> {
  if (config === null) await store.removeItem(CONFIG_KEY);
  else await store.setItem(CONFIG_KEY, JSON.stringify(config));
}

/** The last signed-in user, so the app can open while the server is unreachable. */
export async function loadCachedUser(store: KeyValueStore): Promise<User | null> {
  try {
    const raw = await store.getItem(USER_KEY);
    return raw ? (JSON.parse(raw) as User) : null;
  } catch {
    return null;
  }
}

export async function saveCachedUser(store: KeyValueStore, user: User | null): Promise<void> {
  if (user === null) await store.removeItem(USER_KEY);
  else await store.setItem(USER_KEY, JSON.stringify(user));
}
