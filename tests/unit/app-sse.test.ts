import { describe, expect, it } from "vitest";
import { parseAssistantEvent, startAssistant } from "../../src/app/assistant-client.ts";
import { createSSEParser, readSSE } from "../../src/app/sse.ts";
import type { SSEEvent } from "../../src/app/sse.ts";

function parse(chunks: (string | Uint8Array)[]): SSEEvent[] {
  const out: SSEEvent[] = [];
  const p = createSSEParser((e) => out.push(e));
  chunks.forEach((c) => p.push(c));
  p.end();
  return out;
}

describe("SSE parser", () => {
  it("parses one event", () => {
    expect(parse(['event: delta\ndata: {"text":"Hi"}\n\n'])).toEqual([{ event: "delta", data: '{"text":"Hi"}' }]);
  });
  it("parses several events in one chunk", () => {
    const out = parse(['event: delta\ndata: {"text":"a"}\n\nevent: delta\ndata: {"text":"b"}\n\nevent: done\ndata: {"remaining":2}\n\n']);
    expect(out.map((e) => e.event)).toEqual(["delta", "delta", "done"]);
  });
  it("handles chunks split mid-line and mid-event", () => {
    const out = parse(["event: del", 'ta\ndata: {"te', 'xt":"Hi"}\n', "\nevent: done\nda", 'ta: {"remaining":1}\n\n']);
    expect(out).toEqual([
      { event: "delta", data: '{"text":"Hi"}' },
      { event: "done", data: '{"remaining":1}' },
    ]);
  });
  it("handles CRLF, including a CRLF split across chunks", () => {
    expect(parse(["event: delta\r\ndata: x\r\n\r\n"])).toEqual([{ event: "delta", data: "x" }]);
    expect(parse(["event: delta\r", "\ndata: x\r", "\n\r", "\n"])).toEqual([{ event: "delta", data: "x" }]);
  });
  it("handles bare CR line endings", () => {
    expect(parse(["event: delta\rdata: x\r\r"])).toEqual([{ event: "delta", data: "x" }]);
  });
  it("joins multi-line data, ignores comments, and defaults the event name", () => {
    expect(parse([": keep-alive\ndata: a\ndata: b\n\n"])).toEqual([{ event: "message", data: "a\nb" }]);
  });
  it("discards an event that never ended", () => {
    expect(parse(["event: delta\ndata: partial"])).toEqual([]);
  });
  it("decodes multi-byte characters split across byte chunks", () => {
    const bytes = new TextEncoder().encode('event: delta\ndata: {"text":"café"}\n\n');
    const cut = bytes.indexOf(0xc3) + 1; // splits the two-byte é
    const out = parse([bytes.slice(0, cut), bytes.slice(cut)]);
    expect(JSON.parse(out[0]!.data)).toEqual({ text: "café" });
  });
});

describe("assistant events", () => {
  it("maps frames to typed events", () => {
    expect(parseAssistantEvent({ event: "delta", data: '{"text":"Hi"}' })).toEqual({ type: "delta", text: "Hi" });
    expect(parseAssistantEvent({ event: "done", data: '{"remaining":2}' })).toEqual({ type: "done", remaining: 2 });
    expect(parseAssistantEvent({ event: "done", data: "{}" })).toEqual({ type: "done", remaining: null });
    expect(parseAssistantEvent({ event: "error", data: '{"code":"busy","message":"x"}' })).toEqual({ type: "error", code: "busy", message: "x" });
  });
  it("ignores bad JSON and unknown events", () => {
    expect(parseAssistantEvent({ event: "delta", data: "{nope" })).toBeNull();
    expect(parseAssistantEvent({ event: "mystery", data: "{}" })).toBeNull();
    expect(parseAssistantEvent({ event: "delta", data: '{"text":5}' })).toBeNull();
  });
});

function streamResponse(parts: string[], init: ResponseInit = { headers: { "content-type": "text/event-stream" } }): Response {
  const enc = new TextEncoder();
  const body = new ReadableStream<Uint8Array>({
    start(c) {
      parts.forEach((p) => c.enqueue(enc.encode(p)));
      c.close();
    },
  });
  return new Response(body, init);
}

describe("readSSE and startAssistant", () => {
  it("reads a whole streamed response", async () => {
    const out: SSEEvent[] = [];
    await readSSE(streamResponse(['event: delta\ndata: {"text":"a"}\n\n', 'event: done\ndata: {"remaining":0}\n\n']), (e) => out.push(e));
    expect(out).toHaveLength(2);
  });
  const req = { listingId: "x", question: "q", profile: { county: "broward", stage: "idea", forProfit: true, needs: [] } as const, deviceId: "d" };
  it("returns the stream for a 200 event-stream", async () => {
    const r = await startAssistant(async () => streamResponse([]), { ...req, profile: { ...req.profile, needs: [] } });
    expect(r.ok).toBe(true);
  });
  it("reads the code from a JSON error body", async () => {
    const r = await startAssistant(async () => Response.json({ code: "quota_exceeded", message: "m" }, { status: 429 }), { ...req, profile: { ...req.profile, needs: [] } });
    expect(r).toEqual({ ok: false, status: 429, code: "quota_exceeded" });
  });
  it("copes with a non-JSON 429 from the platform", async () => {
    const r = await startAssistant(async () => new Response("Too Many Requests", { status: 429 }), { ...req, profile: { ...req.profile, needs: [] } });
    expect(r).toEqual({ ok: false, status: 429, code: null });
  });
  it("treats a 200 that is not an event stream as unavailable", async () => {
    const r = await startAssistant(async () => new Response("<html>", { status: 200, headers: { "content-type": "text/html" } }), { ...req, profile: { ...req.profile, needs: [] } });
    expect(r).toMatchObject({ ok: false, code: "unavailable" });
  });
  it("sends JSON with the right content type", async () => {
    let seen: RequestInit | undefined;
    await startAssistant(async (_u, init) => { seen = init; return streamResponse([]); }, { ...req, profile: { ...req.profile, needs: [] } });
    expect((seen?.headers as Record<string, string>)["content-type"]).toBe("application/json");
    expect(seen?.method).toBe("POST");
  });
});
