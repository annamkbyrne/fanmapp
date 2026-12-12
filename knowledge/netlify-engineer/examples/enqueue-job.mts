// netlify/functions/console-job-start.mts (shape). Sync half of a long job: <1 s, then 202.
// In production: deps = { store: getStore({ name: "agent-jobs", consistency: "strong" }), fetch, env: process.env }
type Store = { setJSON(key: string, value: unknown): Promise<unknown> };
type Deps = { store: Store; fetch: typeof fetch; env: Record<string, string | undefined>; now?: () => number };

export function makeHandler({ store, fetch: doFetch, env, now = Date.now }: Deps) {
  return async (req: Request): Promise<Response> => {
    const body = await req.json().catch(() => null) as { agent?: unknown; prompt?: unknown } | null;
    if (!body || typeof body.agent !== "string" || !/^[a-z0-9-]{1,64}$/.test(body.agent)
        || typeof body.prompt !== "string" || body.prompt.length === 0 || body.prompt.length > 8000) {
      return Response.json({ error: { code: "bad_request", message: "Choose an agent and write a request." } },
        { status: 400, headers: { "Cache-Control": "no-store" } });
    }
    const jobId = crypto.randomUUID();
    await store.setJSON(`job/${jobId}`, { status: "queued", agent: body.agent, createdAt: now(), hops: 0 });
    await store.setJSON(`job/${jobId}/messages`, [{ role: "user", content: body.prompt }]);
    // Background payloads are capped at 256 KB: send only the ID. The worker re-checks the internal key.
    await doFetch(new URL("/.netlify/functions/console-job-worker", env.URL).toString(), {
      method: "POST",
      headers: { "content-type": "application/json", "x-internal-key": env.CONSOLE_INTERNAL_KEY ?? "" },
      body: JSON.stringify({ jobId }),
    });
    return Response.json({ jobId }, { status: 202, headers: { "Cache-Control": "no-store" } });
  };
}
