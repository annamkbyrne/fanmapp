# Frontend builder's examples

| File | What it shows |
|---|---|
| `sse-parser.mts` + test | A spec-correct incremental `text/event-stream` parser for `fetch()` bodies. It handles 1-byte chunks, split UTF-8 characters and split CRLF, comments, multi-line data, and discards an incomplete trailing event. |
| `stream-announcer.mts` + test | Streaming AI answers announced politely: sentence-sized, rate-limited, then "Answer complete." Errors are announced too. |

Run: `cd knowledge && node --test "frontend-builder/examples/*.test.mts"`

To see these working in a browser, look at `qa-engineer/examples/site/index.html` and its Playwright specs (a live region and an SSE reader on Pixel 7).
