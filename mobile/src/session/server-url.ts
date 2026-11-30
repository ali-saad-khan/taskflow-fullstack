/**
 * Turns what a person types ("192.168.1.10:8000", "http://my.server") into the API base URL the
 * app talks to, e.g. "http://192.168.1.10:8000/api/v1". Returns null for input that cannot be a URL.
 */
export function normalizeServerUrl(input: string): string | null {
  let value = input.trim();
  if (value === "") return null;
  if (/^[a-z][a-z0-9+.-]*:\/\//i.test(value) && !/^https?:\/\//i.test(value)) return null;
  if (!/^https?:\/\//i.test(value)) value = `http://${value}`;
  let url: URL;
  try {
    url = new URL(value);
  } catch {
    return null;
  }
  if (!url.hostname || (url.protocol !== "http:" && url.protocol !== "https:")) return null;
  const path = url.pathname.replace(/\/+$/, "");
  const base = `${url.protocol}//${url.host}${path === "" ? "/api/v1" : path}`;
  return base;
}

/** Plain HTTP sends the password unencrypted; the UI warns about it. */
export function isCleartext(baseUrl: string): boolean {
  return baseUrl.toLowerCase().startsWith("http://");
}

export type ConnectionResult =
  | { ok: true; message: string }
  | { ok: false; reason: "unreachable" | "not_taskflow" | "timeout"; message: string };

/**
 * Checks that `baseUrl` is a TaskFlow API: an unauthenticated GET /auth/me must answer 401 in the
 * API's error envelope. No credentials are sent.
 */
export async function testConnection(
  baseUrl: string,
  fetchImpl: typeof fetch = fetch,
  timeoutMs = 8000,
): Promise<ConnectionResult> {
  const controller = new AbortController();
  const timer = setTimeout(() => controller.abort(), timeoutMs);
  let res: Response;
  try {
    res = await fetchImpl(`${baseUrl}/auth/me`, {
      headers: { Accept: "application/json" },
      signal: controller.signal,
    });
  } catch {
    return {
      ok: false,
      reason: controller.signal.aborted ? "timeout" : "unreachable",
      message: controller.signal.aborted
        ? "The server took too long to answer."
        : "Could not reach the server. Check the address, the Wi-Fi network and that the API is running.",
    };
  } finally {
    clearTimeout(timer);
  }
  const body: unknown = await res.json().catch(() => null);
  const code = (body as { code?: string } | null)?.code;
  if (res.status === 401 && code === "unauthenticated") {
    return { ok: true, message: "Connected to a TaskFlow API." };
  }
  return {
    ok: false,
    reason: "not_taskflow",
    message: "That address answered, but it does not look like the TaskFlow API.",
  };
}
