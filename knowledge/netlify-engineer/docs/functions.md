# Netlify Functions: shape, routing and limits

Sources (retrieved 2026-12-12):
- https://docs.netlify.com/build/functions/get-started/
- https://docs.netlify.com/build/functions/configuration/
- https://docs.netlify.com/build/functions/background-functions/

## Function shape
- Files go in `netlify/functions/` (the default functions directory). `hello.mts`, `hello/hello.mts` and `hello/index.mts` all create a function named `hello`.
- If a `.js` and a `.ts` file share a name, **the JavaScript one is deployed** and the TypeScript one is ignored.
- A function is a default export that takes a web `Request` and a Netlify `Context` and returns a web `Response`. Routing goes in `export const config: Config = { path: "/hello" }`.
- `npm install @netlify/functions` gives you the `Config` and `Context` types. No other tooling is needed. A `tsconfig.json` is loaded from the functions directory, the repo root or the base directory.

```ts
import type { Config, Context } from "@netlify/functions";
export default async (req: Request, context: Context) => new Response("Hello, world!");
export const config: Config = { path: "/hello" };
```

## Default limits (Configuration → Default values)
| Setting | Value |
|---|---|
| Synchronous execution | 60 s |
| Streaming | 60 s, 20 MB response |
| Scheduled | 30 s |
| Background | 15 min |
| Buffered request/response payload | 6 MB |
| Background payload | 256 KB |
| Memory | 1024 MB |
| Region | `cmh` by default |

## Background functions
- Turn one on with `background: true` in `config` (or `[functions.<name>] background = true` in `netlify.toml`, or the legacy `-background` filename suffix).
- The client gets an **empty `202`** right away. The function keeps running for up to 15 minutes.
- If the invocation returns an error, Netlify retries it (per the docs: once after 1 minute, then again after 2 more minutes). **Handlers must be idempotent.**
- Background functions **can't stream**, because they return no response. Send results somewhere else (Blobs, the database, email).

## Local testing
Vite frameworks use `@netlify/vite-plugin`. Otherwise use the Netlify CLI (`netlify dev`), which emulates functions, Blobs, env vars and redirects. Logs and metrics are in the Netlify UI, or stream them with the CLI.

## What this means for FANM
- Chat and assistant endpoints stream and must finish in under 60 s. Agent jobs run as background functions with Blobs checkpoints (see the `serverless-long-jobs` skill).
- Scheduled functions (30 s) only *enqueue* work. They never do the work themselves.
