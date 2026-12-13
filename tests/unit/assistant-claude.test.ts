// Runs the real Anthropic SDK against a fake fetch (no network) to prove the exact request
// we send: model, adaptive thinking, low effort, max_tokens, server-side fallback beta.
import { describe, expect, test } from "vitest";
import { createClaudeClient, FALLBACK_BETA, MAX_TOKENS, MODEL } from "../../netlify/functions/_lib/assistant-claude.ts";
import { mapUpstreamError } from "../../netlify/functions/_lib/assistant-errors.ts";

const sse = (events: [string, unknown][]) =>
  events.map(([name, data]) => `event: ${name}\ndata: ${JSON.stringify(data)}\n\n`).join("");

function streamResponse(stopReason: string, texts: string[]): Response {
  const events: [string, unknown][] = [
    ["message_start", { type: "message_start", message: { id: "msg_1", type: "message", role: "assistant", model: MODEL, content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 11, output_tokens: 0 } } }],
    ["content_block_start", { type: "content_block_start", index: 0, content_block: { type: "thinking", thinking: "", signature: "" } }],
    ["content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "thinking_delta", thinking: "private reasoning" } }],
    ["content_block_stop", { type: "content_block_stop", index: 0 }],
    ["content_block_start", { type: "content_block_start", index: 1, content_block: { type: "text", text: "" } }],
    ...texts.map((t): [string, unknown] => ["content_block_delta", { type: "content_block_delta", index: 1, delta: { type: "text_delta", text: t } }]),
    ["content_block_stop", { type: "content_block_stop", index: 1 }],
    ["message_delta", { type: "message_delta", delta: { stop_reason: stopReason, stop_sequence: null }, usage: { output_tokens: 7 } }],
    ["message_stop", { type: "message_stop" }],
  ];
  return new Response(sse(events), { status: 200, headers: { "content-type": "text/event-stream", "request-id": "req_sdk1" } });
}

async function collect(stream: ReturnType<ReturnType<typeof createClaudeClient>["stream"]>) {
  const parts: string[] = [];
  for await (const t of stream.text) parts.push(t);
  return { parts, info: await stream.final() };
}

describe("real SDK with a fake fetch", () => {
  test("sends the intended request and yields only text deltas", async () => {
    const seen: Request[] = [];
    const fake = (async (input: RequestInfo | URL, init?: RequestInit) => {
      seen.push(new Request(input, init));
      return streamResponse("end_turn", ["Hi ", "there"]);
    }) as typeof fetch;
    const client = createClaudeClient({ apiKey: "sk-ant-test-not-real", fetch: fake });
    const { parts, info } = await collect(client.stream({ system: "SYS", user: "USER" }, new AbortController().signal));

    expect(parts).toEqual(["Hi ", "there"]); // thinking text is never forwarded
    expect(info).toMatchObject({ stopReason: "end_turn", usage: { inputTokens: 11, outputTokens: 7 } });

    expect(seen).toHaveLength(1);
    const raw = await seen[0]!.text();
    const body = JSON.parse(raw);
    expect(body).toMatchObject({
      model: "claude-opus-5-5",
      max_tokens: MAX_TOKENS,
      stream: true,
      thinking: { type: "adaptive" },
      output_config: { effort: "low" },
      fallbacks: "default",
      system: "SYS",
      messages: [{ role: "user", content: "USER" }],
    });
    expect(MAX_TOKENS).toBe(2048);
    expect(seen[0]!.headers.get("anthropic-beta")).toContain(FALLBACK_BETA);
    expect(FALLBACK_BETA).toBe("server-side-fallback-2026-07-01");
    expect(raw).not.toContain("sk-ant-test-not-real");
  });

  test("reports a refusal stop reason", async () => {
    const fake = (async () => streamResponse("refusal", [])) as unknown as typeof fetch;
    const { info } = await collect(createClaudeClient({ apiKey: "k", fetch: fake }).stream({ system: "s", user: "u" }, new AbortController().signal));
    expect(info.stopReason).toBe("refusal");
  });

  test("a 529 from upstream surfaces with a status the mapper turns into busy", async () => {
    const fake = (async () =>
      new Response(JSON.stringify({ type: "error", error: { type: "overloaded_error", message: "upstream detail" } }), {
        status: 529,
        headers: { "content-type": "application/json", "retry-after-ms": "1" },
      })) as unknown as typeof fetch;
    const stream = createClaudeClient({ apiKey: "k", fetch: fake }).stream({ system: "s", user: "u" }, new AbortController().signal);
    const err = await collect(stream).catch((e: unknown) => e);
    const mapped = mapUpstreamError(err);
    expect(mapped.code).toBe("busy");
    expect(JSON.stringify(mapped)).not.toContain("upstream detail");
  });
});

describe("SDK log level (R2)", () => {
  test("ANTHROPIC_LOG=debug never writes the question or system prompt to the logs", async () => {
    const saved = process.env["ANTHROPIC_LOG"];
    process.env["ANTHROPIC_LOG"] = "debug";
    const out: string[] = [];
    const orig = { log: console.log, info: console.info, debug: console.debug, warn: console.warn, error: console.error };
    for (const k of Object.keys(orig) as (keyof typeof orig)[]) console[k] = (...a: unknown[]) => void out.push(a.map((x) => (typeof x === "string" ? x : JSON.stringify(x))).join(" "));
    try {
      const fake = (async () => streamResponse("end_turn", ["ok"])) as unknown as typeof fetch;
      const client = createClaudeClient({ apiKey: "sk-ant-test-not-real", fetch: fake });
      await collect(client.stream({ system: "SYSTEM-MARKER-XYZ", user: "my zebra-striped secret question" }, new AbortController().signal));
    } finally {
      Object.assign(console, orig);
      if (saved === undefined) delete process.env["ANTHROPIC_LOG"];
      else process.env["ANTHROPIC_LOG"] = saved;
    }
    const all = out.join("\n");
    expect(all).not.toContain("zebra");
    expect(all).not.toContain("SYSTEM-MARKER");
    expect(all).not.toContain("sk-ant-test-not-real");
  });
});

describe("mapUpstreamError", () => {
  test.each([
    [429, "busy", false],
    [529, "busy", false],
    [400, "bad_input", false],
    [413, "bad_input", false],
    [401, "unavailable", true],
    [402, "unavailable", true],
    [403, "unavailable", true],
    [404, "unavailable", true],
    [500, "unavailable", false],
    [504, "unavailable", false],
  ])("%i -> %s (alert %s)", (status, code, alert) => {
    expect(mapUpstreamError({ status })).toMatchObject({ code, alert });
  });
  test("non-error values and timeouts map to unavailable", () => {
    expect(mapUpstreamError(undefined).code).toBe("unavailable");
    expect(mapUpstreamError("boom").code).toBe("unavailable");
    expect(mapUpstreamError(new DOMException("aborted", "AbortError")).code).toBe("unavailable");
  });
});
