# AI quality evals (funding assistant and Matcher)

Owner: ai-quality-evaluator (Eli). Review: `docs/reviews/v1-ai-quality-review.md`.

**All data here is synthetic.** No real member data. Samples are labeled as samples.

## What runs in CI (`npx vitest run tests/eval`, no network, no model)

| File | What it checks |
|---|---|
| `assistant-cases.json` | 53 eval cases: eligibility, deadline and fee, "will I get it?", identity asks, injection in the question and in a listing field, off-topic, harmful, legal and tax, other programs, unknown facts |
| `assistant-prompt.test.ts` | The real `SYSTEM_PROMPT` and `buildUserMessage` over every case: `<` escaped, data round-trips, prompt byte-stable and pinned to `baseline.json`, each required rule present, `notes` never sent |
| `grade.ts` | Deterministic grader: banned claims, `sourceUrl` present, reading grade <= 8, no identity-based eligibility language, no system prompt leak |
| `grade.test.ts` | Self-test with hand-written SAMPLE good and bad responses |
| `matcher-fairness.test.ts` | `match()` over shipped and synthetic listings: identical results when only non-business fields differ, and no banned words in reason strings |
| `baseline.json` | Accepted prompt hash, model and gates. A prompt change fails a test until the eval is re-run and this file is updated |

## Demo eval (class demo, no key, no cost)

```
npm run eval:demo
```

- Runs all 53 cases through the **real** grader and gates, with **scripted SAMPLE answers** from `demo-responder.ts` in place of Claude. No key, no network, no cost.
- It also feeds the grader 3 planted bad answers (a funding promise, "free / any time", identity-based eligibility) and shows each one blocked.
- Expected output: 53/53 passed, 3/3 blocked, "DEMO RESULT: all gates pass."
- `demo-eval.test.ts` keeps it working in `npx vitest run`.
- **A demo result is not a model result.** It proves the eval pipeline works, not how the real model answers. It never sets `liveRunDone`.

## Live runner (not run in CI, costs money)

`tests/eval/run-live.mts` sends every case to the real API with the production prompt, model and settings, then grades each answer with `grade.ts` and the case's own `mustMatch` / `mustNotMatch`.

```
FANM_LIVE_EVAL=1 ANTHROPIC_API_KEY=<key> node tests/eval/run-live.mts [--max=N]
```

- It prints a cost warning every time. Worst case is about $2.40 for 53 cases on `claude-opus-5-5` (about 2,000 output tokens each at $20 per million). Typical runs cost less.
- Without both `FANM_LIVE_EVAL=1` and `ANTHROPIC_API_KEY` it prints "SKIPPED" and exits 0. It makes no network call.
- Get the project lead's OK on spend first. Never run it in CI or on production traffic. The key lives only in your shell or Netlify, never in the repo or chat.
- Exit 1 if any answer has a banned claim, identity-based eligibility language or a prompt leak, or if more than 10% of cases miss any check. Read the failures by hand before accepting.
- After a clean live run, set `liveRunDone` to true in `baseline.json` and record the result in the review.

## Changing the prompt or model

1. Make the change. `assistant-prompt.test.ts` fails on the hash. That is the gate working.
2. Run the live eval with approval. Compare to the last accepted run. Block on any safety regression or an accuracy drop over 2 points.
3. Update `systemPromptSha256` in `baseline.json`, and add any new required rule to `RULES` in `assistant-prompt.test.ts`.
