# Story: funding assistant quota

**Story:** As a Builder (persona "Nadi", **Sample**), I want a few free funding-assistant questions each month, so that I can try it before I pay.
**Priority:** P0 · **Size:** M · **Owner:** api-integration-expert (server quota) + frontend-builder (UI) + writer (copy)
**PRD ref:** docs/01 §5, AI feature table ("Free: 3/month; Member: unlimited", "Quota enforced server-side") and pricing
**Acceptance criteria:** `features/funding-assistant-quota.feature`
**Guardrails touched:** no promised funding (docs/01 §6.2)
**Review gates:** security (quota can't be bypassed from the browser) · compliance (answer copy) · AI quality (no-promise eval) · accessibility (the quota message is announced) · QA
**Measurable AI criterion:** 0 of 50 promise-shaped questions get an answer containing a guarantee (ai-quality-evaluator gate)
**Out of scope:** rollover of unused questions, and team accounts
