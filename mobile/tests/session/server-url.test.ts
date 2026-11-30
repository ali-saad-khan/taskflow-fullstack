import { isCleartext, normalizeServerUrl, testConnection } from "@/session/server-url";

describe("normalizeServerUrl", () => {
  it("adds the scheme and the API path to a bare host and port", () => {
    expect(normalizeServerUrl("192.168.1.10:8000")).toBe("http://192.168.1.10:8000/api/v1");
    expect(normalizeServerUrl("  taskflow.example.com  ")).toBe(
      "http://taskflow.example.com/api/v1",
    );
  });

  it("keeps an explicit scheme and a custom path, and drops trailing slashes", () => {
    expect(normalizeServerUrl("https://api.example.com/")).toBe("https://api.example.com/api/v1");
    expect(normalizeServerUrl("https://example.com/custom/v2///")).toBe(
      "https://example.com/custom/v2",
    );
    expect(normalizeServerUrl("HTTP://10.0.2.2:8000/api/v1")).toBe("http://10.0.2.2:8000/api/v1");
  });

  it("rejects input that cannot be a server address", () => {
    expect(normalizeServerUrl("")).toBeNull();
    expect(normalizeServerUrl("   ")).toBeNull();
    expect(normalizeServerUrl("ftp://example.com")).toBeNull();
    expect(normalizeServerUrl("http://")).toBeNull();
  });
});

describe("isCleartext", () => {
  it("flags plain http only", () => {
    expect(isCleartext("http://10.0.0.2:8000/api/v1")).toBe(true);
    expect(isCleartext("https://api.example.com/api/v1")).toBe(false);
  });
});

describe("testConnection", () => {
  const json = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

  it("accepts a TaskFlow API (401 in the error envelope) and sends no credentials", async () => {
    const fetchImpl = jest
      .fn()
      .mockResolvedValue(json(401, { message: "Unauthenticated.", code: "unauthenticated" }));
    const result = await testConnection("http://x/api/v1", fetchImpl as unknown as typeof fetch);
    expect(result.ok).toBe(true);
    const [url, init] = fetchImpl.mock.calls[0] as [string, RequestInit];
    expect(url).toBe("http://x/api/v1/auth/me");
    expect((init.headers as Record<string, string>).Authorization).toBeUndefined();
  });

  it("rejects an address that answers but is not TaskFlow", async () => {
    const fetchImpl = jest.fn().mockResolvedValue(json(404, { message: "nope" }));
    const result = await testConnection("http://x/api/v1", fetchImpl as unknown as typeof fetch);
    expect(result).toMatchObject({ ok: false, reason: "not_taskflow" });
  });

  it("reports an unreachable server", async () => {
    const fetchImpl = jest.fn().mockRejectedValue(new TypeError("Network request failed"));
    const result = await testConnection("http://x/api/v1", fetchImpl as unknown as typeof fetch);
    expect(result).toMatchObject({ ok: false, reason: "unreachable" });
  });

  it("reports a timeout", async () => {
    const fetchImpl = jest.fn(
      (_u: string, init?: RequestInit) =>
        new Promise<Response>((_res, reject) => {
          init?.signal?.addEventListener("abort", () => reject(new Error("aborted")));
        }),
    );
    const result = await testConnection(
      "http://x/api/v1",
      fetchImpl as unknown as typeof fetch,
      20,
    );
    expect(result).toMatchObject({ ok: false, reason: "timeout" });
  });
});
