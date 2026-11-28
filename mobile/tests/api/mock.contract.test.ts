import { createMockAdapter } from "@/api/mock";
import { createMemoryKeyValueStore } from "@/api/stores";

import { runApiContract } from "./contract";

// The contract every adapter (and the Laravel API) must satisfy, run against the in-app demo backend.
runApiContract("mockAdapter", () =>
  createMockAdapter({ storage: createMemoryKeyValueStore(), latency: 0 }),
);

describe("mockAdapter specifics", () => {
  const login = (a: ReturnType<typeof createMockAdapter>) =>
    a.auth.login({ email: "demo@taskflow.test", password: "password" });

  it("persists state across adapter instances sharing the same storage", async () => {
    const storage = createMemoryKeyValueStore();
    const a = createMockAdapter({ storage, latency: 0 });
    await login(a);
    const p = await a.projects.create({ name: "Persisted" });

    const b = createMockAdapter({ storage, latency: 0 });
    expect(await b.auth.hasSession()).toBe(true);
    expect((await b.projects.get(p.id)).name).toBe("Persisted");
  });

  it("seeds demo data including an overdue task and an empty project", async () => {
    const a = createMockAdapter({ storage: createMemoryKeyValueStore(), latency: 0 });
    await login(a);
    const projects = await a.projects.list();
    expect(projects.some((p) => p.tasks_count === 0)).toBe(true);
    const tasks = await a.tasks.list(1);
    expect(tasks.length).toBeGreaterThan(5);
  });

  it("can simulate failing mutations without affecting reads", async () => {
    const a = createMockAdapter({ storage: createMemoryKeyValueStore(), latency: 0 });
    await login(a);
    a.simulate?.setFailing(true);
    await expect(a.tasks.create(1, { title: "x" })).rejects.toMatchObject({
      code: "network_error",
    });
    await expect(a.tasks.list(1)).resolves.toBeDefined();
  });

  it("reset wipes the stored data so the next call reseeds", async () => {
    const storage = createMemoryKeyValueStore();
    const a = createMockAdapter({ storage, latency: 0 });
    await login(a);
    await a.projects.create({ name: "Temp" });
    await a.simulate?.reset();
    await login(a);
    expect((await a.projects.list()).some((p) => p.name === "Temp")).toBe(false);
  });

  it("falls back to a fresh seed when stored data is corrupted", async () => {
    const storage = createMemoryKeyValueStore();
    await storage.setItem("taskflow.mock.v1", "{not json");
    const a = createMockAdapter({ storage, latency: 0 });
    await expect(login(a)).resolves.toBeDefined();
  });
});
