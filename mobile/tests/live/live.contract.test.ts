import { createHttpAdapter } from "@/api/http";
import { createMemoryTokenStore } from "@/api/stores";

import { runApiContract } from "../api/contract";
import { nodeFetch } from "./node-fetch";

/**
 * Runs the shared contract against a REAL Laravel API through the real HTTP adapter.
 * Skipped unless LIVE_API_URL is set (CI sets it; see `npm run test:live`).
 */
const baseUrl = process.env.LIVE_API_URL;

if (baseUrl) {
  runApiContract("httpAdapter against live Laravel", () =>
    createHttpAdapter({ baseUrl, tokens: createMemoryTokenStore(), fetchImpl: nodeFetch }),
  );
} else {
  it.skip("set LIVE_API_URL to run the contract against a live API", () => {});
}
