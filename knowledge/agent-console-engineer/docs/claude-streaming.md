# Streaming Claude responses through a Netlify Function

Sources (retrieved 2026-12-12):
- https://platform.claude.com/docs/en/build-with-claude/streaming
- `@anthropic-ai/sdk` streaming helpers (`messages.stream`, `.on("text")`, `.finalMessage()`)

## Wire format (Server-Sent Events)
```
event: message_start        data: {"type":"message_start","message":{...,"usage":{...}}}
event: content_block_start  data: {"type":"content_block_start","index":0,"content_block":{"type":"text","text":""}}
event: content_block_delta  data: {"type":"content_block_delta","index":0,"delta":{"type":"text_delta","text":"Hello"}}
event: content_block_stop   data: {"type":"content_block_stop","index":0}
event: message_delta        data: {"type":"message_delta","delta":{"stop_reason":"end_turn"},"usage":{"output_tokens":12}}
event: message_stop         data: {"type":"message_stop"}
```
Other delta types: `input_json_delta` (tool input), `thinking_delta`, `signature_delta`. `ping` events can appear at any point, and an `error` event can arrive mid-stream (for example `overloaded_error`).

## SDK pattern
```ts
const stream = client.messages.stream({ model, max_tokens, system, messages, thinking: { type: "adaptive" }, output_config: { effort: "low" } });
stream.on("text", (delta) => send(delta));    // forward to the browser
const final = await stream.finalMessage();    // full Message: stop_reason, usage
```
- Stream anything that can be long. **It avoids request timeouts.**
- `finalMessage()` gives the assembled message even if you only listened to text deltas.

## Netlify constraints
- Streaming functions are capped at **60 s and 20 MB**. Cap `max_tokens` per route and abort at about 50 s with an `AbortController`. If the work is bigger, enqueue a background job instead.
- Return `new Response(readableStream, { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } })`.
- **Re-encode the stream.** Send the browser only what it needs (text deltas, a final `done` event with `stop_reason`), never raw upstream events or headers.
