import { test } from "node:test";
import assert from "node:assert/strict";
import Anthropic from "@anthropic-ai/sdk";
import { modelFromFrontmatter, streamChat } from "./console-chat.mts";

const AGENT = `---\nname: writer\ndescription: "Warm, plain-spoken writer."\nmodel: sonnet\n---\n\nYou are the writer agent.`;

const sse = (events: [string, unknown][]) => events.map(([e, d]) => `event: ${e}\ndata: ${JSON.stringify(d)}\n\n`).join("");
const CLAUDE_STREAM = sse([
  ["message_start", { type: "message_start", message: { id: "msg_1", type: "message", role: "assistant", model: "claude-sonnet-5-5", content: [], stop_reason: null, stop_sequence: null, usage: { input_tokens: 42, output_tokens: 0 } } }],
  ["content_block_start", { type: "content_block_start", index: 0, content_block: { type: "text", text: "" } }],
  ["content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "Each one " } }],
  ["content_block_delta", { type: "content_block_delta", index: 0, delta: { type: "text_delta", text: "teach one." } }],
  ["content_block_stop", { type: "content_block_stop", index: 0 }],
  ["message_delta", { type: "message_delta", delta: { stop_reason: "end_turn", stop_sequence: null }, usage: { output_tokens: 5 } }],
  ["message_stop", { type: "message_stop" }],
]);

async function readAll(res: Response) {
  const text = await res.text();
  return text.trim().split("\n\n").map((b) => {
    const [ev, data] = b.split("\n");
    return { event: ev.slice(7), data: JSON.parse(data.slice(6)) };
  });
}

test("frontmatter model maps to an exact API model ID", () => {
  assert.equal(modelFromFrontmatter(AGENT), "claude-sonnet-5-5");
  assert.equal(modelFromFrontmatter("---\nname: x\n---\n"), "claude-opus-5-5");
});

test("streams text deltas, then done with stop_reason and usage; request is shaped correctly", async () => {
  let sent: any; let headers: any;
  const client = new Anthropic({ apiKey: "test-key-not-real", maxRetries: 0,
    fetch: (async (_url: any, init: any) => { sent = JSON.parse(init.body); headers = new Headers(init.headers);
      return new Response(CLAUDE_STREAM, { headers: { "content-type": "text/event-stream" } }); }) as any });
  const res = await streamChat(client, AGENT, [{ role: "user", content: "Give me our motto." }]);
  assert.equal(res.headers.get("content-type"), "text/event-stream");
  const events = await readAll(res);
  assert.deepEqual(events.filter((e) => e.event === "delta").map((e) => e.data.text).join(""), "Each one teach one.");
  const done = events.at(-1)!;
  assert.equal(done.event, "done");
  assert.equal(done.data.stop_reason, "end_turn");
  assert.equal(done.data.usage.output_tokens, 5);
  assert.equal(sent.model, "claude-sonnet-5-5");
  assert.deepEqual(sent.thinking, { type: "adaptive" });
  assert.equal(sent.output_config.effort, "low");
  assert.equal(sent.system, "You are the writer agent.");
  assert.match(headers.get("anthropic-beta"), /server-side-fallback-2026-07-01/);
  assert.equal(sent.temperature, undefined);
});

test("upstream errors become a safe error event (no upstream body leaks)", async () => {
  const client = new Anthropic({ apiKey: "test-key-not-real", maxRetries: 0,
    fetch: (async () => new Response(JSON.stringify({ type: "error", error: { type: "rate_limit_error", message: "secret internal detail" } }),
      { status: 429, headers: { "content-type": "application/json" } })) as any });
  const events = await readAll(await streamChat(client, AGENT, [{ role: "user", content: "hi" }]));
  assert.equal(events.at(-1)!.event, "error");
  assert.equal(events.at(-1)!.data.code, "busy");
  assert.doesNotMatch(JSON.stringify(events), /secret internal detail/);
});
