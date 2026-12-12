# Agent-console engineer: worked examples

All three examples run offline. `fetch` is injected, so **no real Claude or GitHub call is made and no key is needed**. Run them with `npm test` in `knowledge/`.

| File | Shows |
|---|---|
| `console-chat.mts` + test | The streaming chat function. It loads the agent's model from its frontmatter, calls Claude through the official SDK (adaptive thinking, effort, server-side fallbacks), re-encodes text deltas as our own SSE, and reports `stop_reason` and `usage`. |
| `github-commit.mts` + test | The atomic multi-file commit for Approve: ref → stale check → commit → tree → commit → `PATCH` with `force:false`. A stale base makes **zero** write calls. |
| `propose-change.mts` + test | The `propose_change` strict tool schema and the server-side validator: zod schema, path allow-list and DENY list, traversal checks, size limits and a secret scan. |
