# Claude Messages API (server-side, from Netlify Functions)

Sources (retrieved 2026-12-12):
- https://platform.claude.com/docs/en/api/messages
- https://platform.claude.com/docs/en/build-with-claude/adaptive-thinking
- https://platform.claude.com/docs/en/build-with-claude/refusals-and-fallback
- Anthropic's official TypeScript SDK reference (`@anthropic-ai/sdk`, v1.20 tested here)

## The one endpoint
`POST https://api.anthropic.com/v1/messages`, with the key in an auth header (`x-api-key` in the raw-HTTP docs; `@anthropic-ai/sdk` 1.x sends `Authorization: Bearer <key>`, as verified in `api-integration-expert/examples/claude-client.test.mts`), `anthropic-version` and `content-type: application/json`. The SDK sets them all. Tools, structured outputs, thinking and streaming are all options on this one endpoint.

```ts
import Anthropic from "@anthropic-ai/sdk";
const client = new Anthropic(); // reads ANTHROPIC_API_KEY (and ANTHROPIC_BASE_URL, which the Netlify AI Gateway sets)
const msg = await client.messages.create({
  model: "claude-opus-5-5",
  max_tokens: 4096,
  system: "You are the FANM writer agent…",
  messages: [{ role: "user", content: "Draft a 2-sentence intro." }],
  thinking: { type: "adaptive" },
  output_config: { effort: "low" },
});
```

## Request rules for current models
- **Thinking:** `{ type: "adaptive" }` (or omit it). On Claude Opus 5.5, `{type:"disabled"}` and `budget_tokens` **return 400**.
- **Effort:** `output_config.effort` takes `low | medium | high | xhigh | max`. **Opus 5.5 defaults to `medium`**, so set it per route: chat `low`, code proposals `high`.
- **No forced `tool_choice`** (`any` or `tool`) on Opus 5.5 or Sonnet 5.5; both return 400. Use `auto` and name the tool in the prompt.
- **No assistant prefill.** Use structured outputs (`output_config.format`) for JSON.
- **Sampling params:** `temperature`, `top_p` and `top_k` are rejected on Opus 5.5. Don't send them.

## Response
`content` holds typed blocks (`text`, `thinking`, `tool_use`). **Check `stop_reason` before reading content:**

| `stop_reason` | Meaning | Console action |
|---|---|---|
| `end_turn` | Finished | Show the answer |
| `tool_use` | Wants a tool | Run the tool, send a `tool_result` |
| `max_tokens` | Cut off | Ask to continue, or hand off to a background job |
| `refusal` | Safety decline (HTTP 200, details in `stop_details`) | Show a neutral message; don't retry the same input |
| `pause_turn` | Server-side tool loop paused | Send the content back to continue |

`usage` reports `input_tokens`, `output_tokens` and `cache_read_input_tokens`. **Record it on every call** against `CONSOLE_DAILY_BUDGET_USD`.

## Refusal fallbacks (on by default in our code)
Use `client.beta.messages.create/stream` with `betas: ["server-side-fallback-2026-07-01"]` and `fallbacks: "default"`. On a policy decline, the API re-runs the request on a fallback model within the same call.

## Errors
The SDK retries 429, 5xx and connection errors twice by default. Catch typed errors, most specific first: `Anthropic.RateLimitError` → `Anthropic.APIStatusError` → `Anthropic.APIConnectionError`. Never return upstream error bodies to the browser.
