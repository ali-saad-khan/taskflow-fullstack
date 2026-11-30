import { createApi } from "@/api";
import { createMemoryKeyValueStore, createMemoryTokenStore } from "@/api/stores";

describe("createApi", () => {
  it("demo mode returns the in-app backend and works with no server", async () => {
    const api = createApi({ mode: "demo" }, { storage: createMemoryKeyValueStore() });
    expect(api.mode).toBe("mock");
    await api.auth.login({ email: "demo@taskflow.test", password: "password" });
    expect((await api.projects.list()).length).toBeGreaterThan(0);
  });

  it("server mode returns the HTTP adapter pointed at the given URL", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(new Response(JSON.stringify({ data: [] })));
    const api = createApi(
      { mode: "server", baseUrl: "http://192.168.1.10:8000/api/v1" },
      {
        tokens: createMemoryTokenStore("t"),
        storage: createMemoryKeyValueStore(),
        fetchImpl: fetchImpl as unknown as typeof fetch,
      },
    );
    expect(api.mode).toBe("http");
    await api.projects.list();
    expect(fetchImpl.mock.calls[0][0]).toBe("http://192.168.1.10:8000/api/v1/projects");
  });
});
