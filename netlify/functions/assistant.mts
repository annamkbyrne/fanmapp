// POST /api/assistant: streams a funding answer about one listing (ADR 0002).
// The route is declared here; there is no redirect in netlify.toml.
import type { Config } from "@netlify/functions";
import { getStore } from "@netlify/blobs";
import listingsJson from "../../content/listings/listings.json";
import { ListingsSchema } from "../../src/shared/listing-schema.ts";
import { createClaudeClient } from "./_lib/assistant-claude.ts";
import { handleAssistant } from "./_lib/assistant-handler.ts";
import { consoleLogger } from "./_lib/assistant-log.ts";
import { QUOTA_STORE_NAME, type QuotaStore } from "./_lib/assistant-quota.ts";

export const config: Config = {
  path: "/api/assistant",
  rateLimit: { windowLimit: 5, windowSize: 60, aggregateBy: ["ip", "domain"] },
};

let cachedListings: ReturnType<typeof ListingsSchema.parse> | undefined;
function listings() {
  cachedListings ??= ListingsSchema.parse(listingsJson);
  return cachedListings;
}

/** Read only here, never logged. Netlify.env is checked in case process.env lacks it. */
function readApiKey(): string | undefined {
  const g = globalThis as { Netlify?: { env?: { get(name: string): string | undefined } } };
  const key = process.env["ANTHROPIC_API_KEY"] ?? g.Netlify?.env?.get("ANTHROPIC_API_KEY");
  return key && key.trim() !== "" ? key : undefined;
}

function blobQuotaStore(): QuotaStore {
  const store = getStore({ name: QUOTA_STORE_NAME, consistency: "strong" });
  return {
    async getCount(key) {
      const r = await store.getWithMetadata(key, { type: "json" });
      if (r === null) return null;
      if (r.etag === undefined) throw new Error("quota entry has no etag"); // can't compare-and-set; fail closed
      const count = (r.data as { count?: unknown } | null)?.count;
      return { count: typeof count === "number" && count >= 0 ? count : 0, etag: r.etag };
    },
    async getUsd(key) {
      const r = await store.getWithMetadata(key, { type: "json" });
      if (r === null) return null;
      if (r.etag === undefined) throw new Error("budget entry has no etag");
      const usd = (r.data as { usd?: unknown } | null)?.usd;
      return { usd: typeof usd === "number" && usd >= 0 ? usd : 0, etag: r.etag };
    },
    async createUsd(key, usd) {
      return (await store.setJSON(key, { usd }, { onlyIfNew: true })).modified;
    },
    async updateUsd(key, usd, etag) {
      return (await store.setJSON(key, { usd }, { onlyIfMatch: etag })).modified;
    },
    async createCount(key, count) {
      return (await store.setJSON(key, { count }, { onlyIfNew: true })).modified;
    },
    async updateCount(key, count, etag) {
      return (await store.setJSON(key, { count }, { onlyIfMatch: etag })).modified;
    },
  };
}

export default async (req: Request): Promise<Response> =>
  handleAssistant(req, {
    listings: listings(),
    getApiKey: readApiKey,
    getEnv: () => ({
      disabled: process.env["ASSISTANT_DISABLED"],
      dailyBudgetUsd: process.env["ASSISTANT_DAILY_BUDGET_USD"],
      demo: process.env["ASSISTANT_DEMO"],
      allowedOrigins: [process.env["URL"], process.env["DEPLOY_PRIME_URL"]].filter((v): v is string => !!v),
    }),
    getQuotaStore: blobQuotaStore,
    createClaude: (apiKey) => createClaudeClient({ apiKey }),
    now: () => new Date(),
    log: consoleLogger,
    requestId: () => crypto.randomUUID(),
  });
