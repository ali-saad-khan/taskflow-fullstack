import { createHttpAdapter } from "@/api/http";
import { createMemoryTokenStore } from "@/api/stores";
import { ApiError } from "@/api/types";

const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe("httpAdapter (stubbed fetch)", () => {
  it("stores the token on login and sends it as a Bearer header, unwrapping { data }", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(
        json(200, { user: { id: 1, name: "A", email: "a@a.io" }, token: "tok" }),
      )
      .mockResolvedValueOnce(json(200, { data: [{ id: 5, name: "P" }] }));
    const tokens = createMemoryTokenStore();
    const http = createHttpAdapter({
      baseUrl: "http://x/api/v1/",
      tokens,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await http.auth.login({ email: "a@a.io", password: "pw" });
    expect(await http.auth.hasSession()).toBe(true);
    expect(await tokens.get()).toBe("tok");
    const projects = await http.projects.list();

    expect(projects).toEqual([{ id: 5, name: "P" }]);
    const [url, init] = fetchImpl.mock.calls[1] as [string, RequestInit];
    expect(url).toBe("http://x/api/v1/projects");
    expect((init.headers as Record<string, string>).Authorization).toBe("Bearer tok");
  });

  it("maps the Laravel error envelope to ApiError and network failures to status 0", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(
        json(422, { message: "bad", code: "validation_failed", errors: { title: ["required"] } }),
      )
      .mockRejectedValueOnce(new TypeError("offline"));
    const http = createHttpAdapter({
      baseUrl: "http://x",
      tokens: createMemoryTokenStore(),
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });

    await expect(http.tasks.create(1, { title: "" })).rejects.toMatchObject({
      status: 422,
      fieldErrors: { title: ["required"] },
    });
    const err = await http.projects.list().catch((e: unknown) => e);
    expect(err).toBeInstanceOf(ApiError);
    expect((err as ApiError).status).toBe(0);
    expect((err as ApiError).code).toBe("network_error");
  });

  it("clears the token on logout even if the request fails", async () => {
    const tokens = createMemoryTokenStore("tok");
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(json(401, { message: "Unauthenticated.", code: "unauthenticated" }));
    const http = createHttpAdapter({
      baseUrl: "http://x",
      tokens,
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(http.auth.logout()).rejects.toBeInstanceOf(ApiError);
    expect(await http.auth.hasSession()).toBe(false);
  });

  it("returns undefined for 204 responses and tolerates non-JSON error bodies", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValueOnce(new Response(null, { status: 204 }))
      .mockResolvedValueOnce(new Response("<html>Bad gateway</html>", { status: 502 }));
    const http = createHttpAdapter({
      baseUrl: "http://x",
      tokens: createMemoryTokenStore("tok"),
      fetchImpl: fetchImpl as unknown as typeof fetch,
    });
    await expect(http.projects.remove(1)).resolves.toBeUndefined();
    await expect(http.projects.list()).rejects.toMatchObject({ status: 502, code: "error" });
  });

  it("gives up on a request that exceeds the timeout", async () => {
    const fetchImpl = jest.fn(
      (_url: string, init?: RequestInit) =>
        new Promise<Response>((_resolve, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const http = createHttpAdapter({
      baseUrl: "http://x",
      tokens: createMemoryTokenStore(),
      fetchImpl: fetchImpl as unknown as typeof fetch,
      timeoutMs: 20,
    });
    await expect(http.projects.list()).rejects.toMatchObject({ status: 0, code: "network_error" });
  });
});
