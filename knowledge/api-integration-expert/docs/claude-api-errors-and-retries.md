# Claude API: errors, retries and request IDs

Sources (retrieved 2026-12-12):
- https://docs.anthropic.com/en/api/errors
- https://github.com/anthropics/anthropic-sdk-typescript (README: "Handling errors", "Retries", "Timeouts")

## Status codes
| Status | `error.type` | Meaning | Retry? |
|---|---|---|---|
| 400 | `invalid_request_error` | Bad format or parameters | No. Fix the request. |
| 401 | `authentication_error` | Missing or invalid key | No. This is a config problem. Alert the team. |
| 402 | `billing_error` | Billing problem | No. Alert the team. |
| 403 | `permission_error` | Not allowed for this credential | No |
| 404 | `not_found_error` | Unknown endpoint or model | No |
| 409 | `conflict_error` | Conflicts with the resource's state | No |
| 413 | `request_too_large` | Over the size limit | No. Trim the input. |
| 429 | `rate_limit_error` | Rate limit or spend cap | Yes, honoring `retry-after` |
| 500 | `api_error` | Service issue | Yes, with backoff |
| 504 | `timeout_error` | Timed out while processing | Yes. For long work, use streaming. |
| 529 | `overloaded_error` | Temporarily overloaded | Yes, with backoff |

- Error bodies look like `{"type":"error","error":{"type":"…","message":"…"},"request_id":"req_…"}`. **Branch on the status or `error.type`, never on the message text,** which can change.
- Every response has a `request-id` header. **Log it** (never the prompt or member data) so problems can be traced with Anthropic support.

## SDK behavior (TypeScript)
- The SDK **retries automatically** on connection errors, 408, 409, 429 and ≥500, with short exponential backoff. The default is **2 retries**. Set it with `maxRetries` (`new Anthropic({ maxRetries: 0 })`, or per request). **Don't wrap the SDK in your own retry loop,** because that multiplies requests.
- Errors are typed: `Anthropic.APIError` and its subclasses `BadRequestError`, `AuthenticationError`, `PermissionDeniedError`, `NotFoundError`, `RateLimitError`, `InternalServerError`, plus `APIConnectionError` and `APIConnectionTimeoutError`. Each has `.status`, `.headers` and `.requestID` (`.request_id` in some versions; check the version you use).
- The default timeout is **10 minutes**. For FANM sync functions, set `timeout` **below Netlify's 60 s** (for example 50 s) so the function can still return a clean error.
- The client accepts a custom `fetch`, which is how tests run without the network (see `examples/claude-client.test.mts`).

## Refusals
On current models, a 200 response can have `stop_reason: "refusal"`. **Always check `stop_reason` before reading `content`.** Opt into server-side fallbacks with beta `server-side-fallback-2026-07-01` and `fallbacks: "default"`.

## FANM mapping (what the browser sees)
| Upstream | Code sent to the app | User copy (writer owns the final wording) |
|---|---|---|
| 429, 529, 500, 504, connection or timeout | `busy` | "Lots of founders are asking right now. Try again in a minute." |
| 400, 413 | `bad_input` | "That was too long or unclear. Try a shorter question." |
| 401, 402, 403, 404 | `unavailable` (and alert the team) | "This tool is down. We've been told." |
| `stop_reason: "refusal"` | `declined` | "I can't help with that one." |

**Never forward upstream bodies, headers or keys to the browser.**
