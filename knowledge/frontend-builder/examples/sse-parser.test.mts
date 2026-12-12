import { test } from "node:test";
import assert from "node:assert/strict";
import { createSSEParser, readSSE, type SSEEvent } from "./sse-parser.mts";

const collect = () => { const out: SSEEvent[] = []; return { out, p: createSSEParser((e) => out.push(e)) }; };

test("basic events, default type, comments ignored", () => {
  const { out, p } = collect();
  p.push(": ping\n\nevent: delta\ndata: Hello\n\ndata: plain\n\n");
  assert.deepEqual(out, [{ event: "delta", data: "Hello" }, { event: "message", data: "plain" }]);
});

test("multi-line data joins with \\n; one leading space stripped; CRLF and CR endings", () => {
  const { out, p } = collect();
  p.push("data:  two spaces\r\ndata:line2\r\n\r\nevent: done\rdata: {}\r\r");
  assert.deepEqual(out, [{ event: "message", data: " two spaces\nline2" }, { event: "done", data: "{}" }]);
});

test("arbitrary chunk boundaries, including inside a UTF-8 character and a CRLF", () => {
  const { out, p } = collect();
  const bytes = new TextEncoder().encode("event: delta\r\ndata: Fanm ✨ café\r\n\r\n");
  for (let i = 0; i < bytes.length; i++) p.push(bytes.slice(i, i + 1)); // 1 byte at a time
  assert.deepEqual(out, [{ event: "delta", data: "Fanm ✨ café" }]);
});

test("incomplete trailing event is discarded at end", () => {
  const { out, p } = collect();
  p.push("data: complete\n\ndata: cut off");
  p.end();
  assert.deepEqual(out, [{ event: "message", data: "complete" }]);
});

test("readSSE reads a real fetch Response stream", async () => {
  const enc = new TextEncoder();
  const body = new ReadableStream({ start(c) { c.enqueue(enc.encode("event: delta\ndata: Hi")); c.enqueue(enc.encode(" there\n\nevent: done\ndata: {}\n\n")); c.close(); } });
  const seen: SSEEvent[] = [];
  await readSSE(new Response(body, { headers: { "content-type": "text/event-stream" } }), (e) => seen.push(e));
  assert.deepEqual(seen, [{ event: "delta", data: "Hi there" }, { event: "done", data: "{}" }]);
});
