---
name: claude-api
description: "Call the Claude API correctly from Netlify Functions with @anthropic-ai/sdk: model IDs, adaptive thinking and effort, strict tools, streaming, refusals and fallbacks, caching, usage. Use for any Claude call."
when_to_use: "Led by api-integration-expert; shared with agent-console-engineer, meta-agent, software-architect, security-expert, ai-quality-evaluator. Roster skill S9."
---

# Claude API (server-side only)

**Never call Claude from the browser.** Only Netlify Functions call it, with the key in env vars (`ANTHROPIC_API_KEY`, or the Netlify AI Gateway).

## Models
| Agent frontmatter | API model ID |
|---|---|
| `opus` / default | `claude-opus-5-5` |
| `sonnet` | `claude-sonnet-5-5` |
| `haiku` | `claude-haiku-5-5` |

Use exact IDs. Never append date suffixes.

## Request rules (Claude Opus 5.5 / Sonnet 5.5)
- `thinking: { type: "adaptive" }`. **Never** `{type:"disabled"}` or `budget_tokens` on Opus 5.5 (both return a 400).
- Depth and cost come from `output_config: { effort: "low" | "medium" | "high" | "xhigh" | "max" }`. Opus 5.5 defaults to `medium`, so set it per route: chat `low`, code jobs `high`.
- **No forced `tool_choice`** (`any` / `tool` return a 400). Use `auto` and name the tool in the prompt.
- Tools use `strict: true` with `additionalProperties: false` and `required`. Re-validate inputs with zod on the server. Parse with `JSON.parse`, never string matching.
- **No assistant prefill** (it returns a 400). Get JSON from structured outputs (`output_config: { format: ... }`).
- Check `stop_reason` before reading content. `"refusal"` comes back as HTTP 200, and `stop_details` explains why.
- Enable server-side fallbacks: `betas: ["server-side-fallback-2026-07-01"]`, `fallbacks: "default"`.

## Streaming
```ts
const stream = client.messages.stream({ model, max_tokens, system, messages, tools,
  thinking: { type: "adaptive" }, output_config: { effort: "low" } });
for await (const ev of stream) { /* forward text_delta as SSE */ }
const msg = await stream.finalMessage();
```
- Use streaming for anything long.
- In a 60 s function, cap `max_tokens` and abort at about 50 s, then hand off to a background job.

## Tool loops
- The SDK's tool runner (`client.beta.messages.toolRunner`) is fine when tools have no side effects. Our `propose_change` only stores a proposal; committing happens in a separate human-approved function.
- Cap iterations (for example, 25). Return `is_error: true` tool results instead of dropping them.

## Caching and cost
- Keep `tools` and `system` byte-stable (no timestamps). Check `usage.cache_read_input_tokens`.
- Record `usage` for every call against the daily budget (see the rate-limits-spend skill).

## Errors
Catch the SDK's typed errors, most specific first (`RateLimitError` → `APIStatusError` → `APIConnectionError`). The SDK already retries twice, so don't write your own retry loop.

Docs: https://platform.claude.com/docs/en/api/messages
