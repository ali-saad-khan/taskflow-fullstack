import { DEMO_CREDENTIALS } from "@/api/demo";
import { createMockAdapter } from "@/api/mock";
import { createMemoryKeyValueStore } from "@/api/stores";
import { ApiError, type Api } from "@/api/types";
import { createOfflineApi } from "@/offline/offline-api";

/** A server that can be switched off: every call fails like a lost connection. */
function setup() {
  const server = createMockAdapter({ storage: createMemoryKeyValueStore() });
  const state = { down: false, broken: false };
  const guard =
    <A extends unknown[], R>(fn: (...a: A) => Promise<R>) =>
    (...a: A): Promise<R> =>
      state.down
        ? Promise.reject(new ApiError(0, "network_error", "Could not reach the server."))
        : state.broken
          ? Promise.reject(new ApiError(500, "server_error", "Boom"))
          : fn(...a);
  const flaky: Api = {
    mode: "http",
    auth: server.auth,
    projects: {
      list: guard(server.projects.list),
      get: guard(server.projects.get),
      create: guard(server.projects.create),
      update: guard(server.projects.update),
      remove: guard(server.projects.remove),
    },
    tasks: {
      list: guard(server.tasks.list),
      create: guard(server.tasks.create),
      update: guard(server.tasks.update),
      remove: guard(server.tasks.remove),
      move: guard(server.tasks.move),
    },
  };
  const storage = createMemoryKeyValueStore();
  const api = createOfflineApi(flaky, { storage });
  return { api, server, state, storage };
}

async function boot() {
  const ctx = setup();
  await ctx.api.auth.login({ ...DEMO_CREDENTIALS });
  const projects = await ctx.api.projects.list();
  const project = projects.find((p) => p.name === "Website relaunch")!;
  const tasks = await ctx.api.tasks.list(project.id); // primes the cache
  return { ...ctx, project, tasks };
}

describe("offline api", () => {
  it("serves cached projects and tasks when the server is unreachable", async () => {
    const { api, state, project, tasks } = await boot();
    state.down = true;
    expect((await api.projects.list()).map((p) => p.id)).toContain(project.id);
    expect((await api.tasks.list(project.id)).length).toBe(tasks.length);
    expect(api.offline!.status().online).toBe(false);
  });

  it("queues a task created offline and sends it later", async () => {
    const { api, server, state, project } = await boot();
    state.down = true;
    const created = await api.tasks.create(project.id, { title: "Offline task" });
    expect(created.id).toBeLessThan(0);
    expect(api.offline!.status().pending).toBe(1);
    expect(api.offline!.status().pendingTaskIds).toEqual([created.id]);
    expect((await api.tasks.list(project.id)).some((t) => t.title === "Offline task")).toBe(true);

    state.down = false;
    await api.offline!.flush();
    expect(api.offline!.status().pending).toBe(0);
    const onServer = await server.tasks.list(project.id);
    expect(onServer.filter((t) => t.title === "Offline task")).toHaveLength(1);
    expect((await api.tasks.list(project.id)).every((t) => t.id > 0)).toBe(true);
  });

  it("replays move, update and delete in order", async () => {
    const { api, server, state, project, tasks } = await boot();
    const [a, b] = tasks.filter((t) => t.status === "todo");
    state.down = true;
    await api.tasks.move(a!.id, { status: "done", position: 0 });
    await api.tasks.update(b!.id, { title: "Renamed offline" });
    await api.tasks.remove(tasks.find((t) => t.status === "doing")!.id);
    expect(api.offline!.status().pending).toBe(3);

    state.down = false;
    await api.offline!.flush();
    const onServer = await server.tasks.list(project.id);
    expect(onServer.find((t) => t.id === a!.id)!.status).toBe("done");
    expect(onServer.find((t) => t.id === b!.id)!.title).toBe("Renamed offline");
    expect(onServer.length).toBe(tasks.length - 1);
  });

  it("applies later edits to a task created offline, using its real id", async () => {
    const { api, server, state, project } = await boot();
    state.down = true;
    const created = await api.tasks.create(project.id, { title: "Draft" });
    await api.tasks.update(created.id, { title: "Final", priority: "high" });
    await api.tasks.move(created.id, { status: "doing", position: 0 });
    state.down = false;
    await api.offline!.flush();
    const found = (await server.tasks.list(project.id)).filter((t) => t.title === "Final");
    expect(found).toHaveLength(1);
    expect(found[0]).toMatchObject({ priority: "high", status: "doing", position: 0 });
  });

  it("drops a queued create that is deleted before it was sent", async () => {
    const { api, state, project } = await boot();
    state.down = true;
    const created = await api.tasks.create(project.id, { title: "Never sent" });
    await api.tasks.remove(created.id);
    expect(api.offline!.status().pending).toBe(0);
  });

  it("lets the server win when it rejects a queued change", async () => {
    const { api, server, state, project, tasks } = await boot();
    const victim = tasks[0]!;
    state.down = true;
    await api.tasks.update(victim.id, { title: "Edited offline" });
    await server.tasks.remove(victim.id); // someone deleted it meanwhile
    state.down = false;
    await api.offline!.flush();
    expect(api.offline!.status().pending).toBe(0);
    expect(api.offline!.status().dropped).toBe(1);
    expect((await api.tasks.list(project.id)).some((t) => t.id === victim.id)).toBe(false);
  });

  it("stops and keeps the queue while the server is still down", async () => {
    const { api, state, project } = await boot();
    state.down = true;
    await api.tasks.create(project.id, { title: "Stays queued" });
    await api.offline!.flush();
    expect(api.offline!.status().pending).toBe(1);
  });

  it("keeps queued changes when the server answers with a 5xx", async () => {
    const { api, state, project } = await boot();
    state.broken = true;
    const created = await api.tasks.create(project.id, { title: "Survives a 500" });
    expect(created.id).toBeLessThan(0);
    await api.offline!.flush();
    expect(api.offline!.status().pending).toBe(1);
    expect(api.offline!.status().dropped).toBe(0);
    state.broken = false;
    await api.offline!.flush();
    expect(api.offline!.status().pending).toBe(0);
  });

  it("does not hide real errors behind the offline path", async () => {
    const { api, project } = await boot();
    await expect(api.tasks.create(project.id, { title: "" })).rejects.toMatchObject({
      status: 422,
    });
    expect(api.offline!.status().pending).toBe(0);
  });

  it("notifies subscribers and clears everything on sign out", async () => {
    const { api, state, project } = await boot();
    const listener = jest.fn();
    api.offline!.subscribe(listener);
    state.down = true;
    await api.tasks.create(project.id, { title: "x" });
    expect(listener).toHaveBeenCalled();
    await api.offline!.clear();
    expect(api.offline!.status().pending).toBe(0);
    expect(await api.projects.list()).toEqual([]);
  });

  it("persists the queue across restarts", async () => {
    const { api, storage, state, project } = await boot();
    state.down = true;
    await api.tasks.create(project.id, { title: "Survives restart" });
    const again = createOfflineApi(api, { storage });
    // a second wrapper over the same storage sees the saved queue
    expect(await storage.getItem("taskflow.queue")).toContain("Survives restart");
    expect(again.offline).toBeDefined();
  });
});
