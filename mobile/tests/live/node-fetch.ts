import http from "node:http";

/**
 * A small `fetch` built on node:http. Inside jest-expo the global `fetch` is Expo's native-backed
 * polyfill, which cannot talk to a server from Node, so the live contract run uses this instead.
 * Plain http only (the CI server is http://127.0.0.1).
 */
export const nodeFetch = ((input: RequestInfo | URL, init: RequestInit = {}) =>
  new Promise<Response>((resolve, reject) => {
    const url = new URL(String(input));
    const req = http.request(
      url,
      { method: init.method ?? "GET", headers: init.headers as Record<string, string> },
      (res) => {
        const chunks: Buffer[] = [];
        res.on("data", (c: Buffer) => chunks.push(c));
        res.on("end", () => {
          const status = res.statusCode ?? 0;
          const noBody = status === 204 || status === 205 || status === 304;
          resolve(new Response(noBody ? null : Buffer.concat(chunks).toString("utf8"), { status }));
        });
      },
    );
    req.on("error", reject);
    init.signal?.addEventListener("abort", () => req.destroy(new Error("aborted")));
    if (init.body) req.write(init.body as string);
    req.end();
  })) as typeof fetch;
