---
name: functions-typescript
description: "Write Netlify Functions in TypeScript/Node (ESM .mts, web Request/Response, streaming bodies, zod validation, shared _lib modules). Use when implementing or reviewing any function code."
when_to_use: "Led by api-integration-expert; shared with agent-console-engineer, netlify-engineer, frontend-builder, qa-engineer. Roster skill S8."
---

# TypeScript for Netlify Functions

## Conventions
- Files live at `netlify/functions/<name>.mts` (ES modules). Shared code goes in `netlify/functions/_lib/*.ts`.
- Use the default export `(req: Request, context: Context) => Response` and `export const config: Config`.
- **Validate every input with zod** before use. Reject unknown fields. Return `400` with a safe message.
- Use web standards: `fetch`, `Response.json()`, `ReadableStream`, `crypto.randomUUID()`, `crypto.subtle`.
- Use `context.params` for path params. Read query strings from `new URL(req.url)`.
- Use `context.waitUntil(p)` for fire-and-forget work. It's still bound by the function's time limit.

## Streaming (SSE)
```ts
const body = new ReadableStream({
  async start(c) {
    const enc = new TextEncoder();
    for await (const chunk of source) c.enqueue(enc.encode(`data: ${JSON.stringify(chunk)}\n\n`));
    c.close();
  },
});
return new Response(body, { headers: { "content-type": "text/event-stream", "cache-control": "no-store" } });
```

## Error handling
- Wrap handlers. Map known errors to `{ error: { code, message } }`. Log details server-side with secrets redacted.
- Never echo `process.env`, tokens, stack traces or upstream error bodies to the client.

## Structure of `_lib`
`auth.ts` · `csrf.ts` · `rate-limit.ts` · `stores.ts` · `allowlist.ts` · `claude.ts` · `github.ts` · `stripe.ts` · `email.ts` · `schemas.ts`

## Quality
Strict TS (`"strict": true`), no `any` in `_lib`, unit tests next to `_lib` modules, and small functions that each do one thing.
