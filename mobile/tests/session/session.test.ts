import { createMemoryKeyValueStore } from "@/api/stores";
import { loadCachedUser, loadConfig, saveCachedUser, saveConfig } from "@/session/config-store";
import { initialSession, sessionReducer } from "@/session/reducer";

const user = { id: 1, name: "Ada", email: "ada@example.com" };

describe("sessionReducer", () => {
  it("starts loading and restores to needs-connection, signed-out or signed-in", () => {
    expect(initialSession.status).toBe("loading");
    expect(
      sessionReducer(initialSession, { type: "restored", config: null, user: null }).status,
    ).toBe("needs-connection");
    const config = { mode: "server", baseUrl: "http://x/api/v1" } as const;
    expect(sessionReducer(initialSession, { type: "restored", config, user: null }).status).toBe(
      "signed-out",
    );
    expect(sessionReducer(initialSession, { type: "restored", config, user }).status).toBe(
      "signed-in",
    );
  });

  it("walks connect, sign in, sign out and disconnect", () => {
    const config = { mode: "demo" } as const;
    let s = sessionReducer(initialSession, { type: "connected", config });
    expect(s).toMatchObject({ status: "signed-out", config });
    s = sessionReducer(s, { type: "signed_in", user });
    expect(s).toMatchObject({ status: "signed-in", user });
    s = sessionReducer(s, { type: "signed_out" });
    expect(s).toMatchObject({ status: "signed-out", user: null, config });
    s = sessionReducer(s, { type: "disconnected" });
    expect(s).toEqual({ status: "needs-connection", config: null, user: null });
  });
});

describe("config store", () => {
  it("round-trips demo and server configs and clears them", async () => {
    const store = createMemoryKeyValueStore();
    expect(await loadConfig(store)).toBeNull();
    await saveConfig(store, { mode: "server", baseUrl: "http://x/api/v1" });
    expect(await loadConfig(store)).toEqual({ mode: "server", baseUrl: "http://x/api/v1" });
    await saveConfig(store, { mode: "demo" });
    expect(await loadConfig(store)).toEqual({ mode: "demo" });
    await saveConfig(store, null);
    expect(await loadConfig(store)).toBeNull();
  });

  it("ignores corrupted or invalid stored values", async () => {
    const store = createMemoryKeyValueStore();
    await store.setItem("taskflow.config.v1", "{oops");
    expect(await loadConfig(store)).toBeNull();
    await store.setItem("taskflow.config.v1", JSON.stringify({ mode: "server" }));
    expect(await loadConfig(store)).toBeNull();
    await store.setItem("taskflow.user.v1", "nope");
    expect(await loadCachedUser(store)).toBeNull();
  });

  it("caches the last user", async () => {
    const store = createMemoryKeyValueStore();
    await saveCachedUser(store, user);
    expect(await loadCachedUser(store)).toEqual(user);
    await saveCachedUser(store, null);
    expect(await loadCachedUser(store)).toBeNull();
  });
});
