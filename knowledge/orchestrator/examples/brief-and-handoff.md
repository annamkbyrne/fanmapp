# A good brief and a good HANDOFF (worked example)

Subagents start fresh (Claude Code subagents docs), so the brief is all they know.

## Brief (orchestrator → api-integration-expert, wave 2)
```
GOAL: Add POST /api/shortlist (save, move stage, remove) for signed-in members.
WHY: Story docs/stories/shortlist.md (P0). Stages: Saved → Applying → Submitted → Funded / Declined (docs/01 §5).
YOU MAY WRITE: netlify/functions/shortlist.mts, netlify/functions/_lib/shortlist.ts, tests/unit/shortlist.test.ts
DO NOT TOUCH: src/**, public/**, netlify.toml
READ FIRST: knowledge/api-integration-expert/** , docs/03-architecture-netlify.md, docs/stories/shortlist.md
ACCEPT WHEN:
  - zod validates input; 400 with a field-level message on bad input
  - member identity comes from the session, never the body
  - 60 s limit respected; no Claude call
  - unit tests pass with no network
GATES AFTER: security-expert (netlify/** change), qa-engineer
RETURN: a HANDOFF block.
```

## HANDOFF (api-integration-expert → orchestrator)
```
HANDOFF
done: POST /api/shortlist with save|move|remove; 9 unit tests pass (node --test, no network)
files: netlify/functions/shortlist.mts, netlify/functions/_lib/shortlist.ts, tests/unit/shortlist.test.ts
needs-from-others:
  - security-expert: review netlify/functions/shortlist.mts (auth from session, rate limit 30/min)
  - frontend-builder: response shape is {items:[{id,listingId,stage,updatedAt}]}; errors {code,message}
  - writer: error copy for codes not_found, invalid_stage
risks: stage history is not stored (only current stage); product-lead to confirm that's fine
```
The orchestrator routes each `needs-from-others` line to that expert in the next wave.
