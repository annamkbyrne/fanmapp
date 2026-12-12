---
name: serverless-long-jobs
description: "Run agent and batch work that outlasts Netlify's 60 s limit: background functions, Blobs checkpoints, leases for idempotent retries, chained continuation past 15 min, polling/SSE status. Use for any long-running job design."
when_to_use: "Led by agent-console-engineer; shared with netlify-engineer, software-architect, content-curator, qa-engineer. Roster skill S6."
---

# Long-running jobs within serverless limits

## Pattern
1. **Enqueue** (sync function, <1 s):
   - Create `job/{uuid}` in Blobs (`consistency: "strong"`) with status `queued`.
   - Store large inputs separately (`job/{uuid}/messages`).
   - Invoke the background worker with **only the job ID**, plus the `X-Internal-Key` header set to `CONSOLE_INTERNAL_KEY`. Payloads are capped at 256 KB.
   - Return `{ jobId }`.
2. **Worker** (`background: true`, ≤15 min):
   - **Take a lease** (`lease: { owner, expiresAt }`). If someone else holds a live lease, exit.
   - **Resume from the last checkpoint.**
   - After every model turn and tool result, write the messages and a log line to Blobs.
   - At about 12 minutes elapsed, save state, set `status: "continuing"`, and invoke a new worker for the same job. Cap at 3 hops, then set `needs_input`.
3. **Status:**
   - `GET /api/.../jobs/:id` returns status plus the last N log lines. The client polls every 2–3 s.
   - Optional: a streaming status endpoint for up to about 55 s, with the client reconnecting using `Last-Event-ID`.
4. **Scheduled work:** the scheduled function (≤30 s) only enqueues chunks (for example, 25 listings each).

## Idempotency rules
- Netlify retries failed background functions, so every step must be safe to repeat.
- Workers **never** perform irreversible actions (no commits, no charges, no emails). They produce proposals or records that a sync, human-triggered function acts on.
- Use deterministic keys for outputs (`proposal/{jobId}`) so a retry overwrites instead of duplicating.

## States
`queued → running → (continuing →)* needs_approval | done | failed | needs_input`

## Test it
Simulate a crash mid-run → the retry resumes from the checkpoint → there is no duplicate output. Use fake timers for the 12-minute handoff.
