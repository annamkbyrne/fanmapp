import { test } from "node:test";
import assert from "node:assert/strict";
import { makeHandler } from "./enqueue-job.mts";

function fakes() {
  const writes = new Map<string, unknown>();
  const calls: { url: string; init: RequestInit }[] = [];
  return {
    writes, calls,
    deps: {
      store: { setJSON: async (k: string, v: unknown) => { writes.set(k, v); } },
      fetch: (async (url: string, init: RequestInit) => { calls.push({ url, init }); return new Response(null, { status: 202 }); }) as any,
      env: { URL: "https://fanm.example", CONSOLE_INTERNAL_KEY: "test-internal-key" },
      now: () => 1_700_000_000_000,
    },
  };
}

test("valid request writes a queued job and invokes the worker with only the job ID", async () => {
  const f = fakes();
  const res = await makeHandler(f.deps)(new Request("https://fanm.example/api/console/jobs", {
    method: "POST", body: JSON.stringify({ agent: "writer", prompt: "Draft the Monday email intro." }) }));
  assert.equal(res.status, 202);
  const { jobId } = await res.json();
  assert.deepEqual(f.writes.get(`job/${jobId}`), { status: "queued", agent: "writer", createdAt: 1_700_000_000_000, hops: 0 });
  assert.equal(f.calls.length, 1);
  assert.equal(f.calls[0].url, "https://fanm.example/.netlify/functions/console-job-worker");
  assert.deepEqual(JSON.parse(f.calls[0].init.body as string), { jobId });
  assert.ok(Buffer.byteLength(f.calls[0].init.body as string) < 256 * 1024);
});

test("invalid input returns 400 and enqueues nothing", async () => {
  const f = fakes();
  const res = await makeHandler(f.deps)(new Request("https://fanm.example/x", { method: "POST", body: JSON.stringify({ agent: "../etc" }) }));
  assert.equal(res.status, 400);
  assert.equal(f.writes.size, 0);
  assert.equal(f.calls.length, 0);
});
