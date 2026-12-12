# MDN: using readable streams (reading a fetch body as it arrives)

Source: https://developer.mozilla.org/en-US/docs/Web/API/Streams_API/Using_readable_streams (retrieved 2026-12-12)

- `response.body` is a `ReadableStream`. Attach a reader with `response.body.getReader()`.
- `reader.read()` returns a promise for `{ value: chunk, done: false }` when a chunk is available, or `{ value: undefined, done: true }` once the stream closes.
- Chunks are **bytes** (`Uint8Array`) with **arbitrary boundaries**. A chunk can end mid-line, or even in the middle of a multi-byte UTF-8 character.
  - Decode with `new TextDecoder()` and `decode(chunk, { stream: true })`, or pipe through `new TextDecoderStream()`.
  - **Buffer until you have a full line or event.**
- Cancel with `reader.cancel()` (for example when the user taps Stop or leaves the screen), or abort the fetch with an `AbortController`.

## FANM use
The chat UI reads `/api/console-chat` and `/api/assistant` bodies as `text/event-stream`, using `fetch` plus a reader rather than `EventSource` (EventSource can't POST or send custom headers such as `X-Console-Request`). See `examples/sse-parser.mts`.
