# Claude docs: prompt engineering overview

Sources (retrieved 2026-12-12):
- https://platform.claude.com/docs/en/build-with-claude/prompt-engineering/overview
- https://platform.claude.com/docs/en/test-and-evaluate/develop-tests

## Key guidance
- **Before you prompt-engineer, have three things:**
  1. a clear definition of success criteria;
  2. a way to test against them empirically;
  3. a first-draft prompt.
- Not every failing criterion is a prompt problem. Latency and cost are sometimes better fixed by **choosing a different model**.
- Techniques (clarity, examples, XML structure, role prompting, thinking, prompt chaining) live in the "Prompting best practices" page, which is the living reference for current models.

## FANM rules for agent and skill prompts
- Every agent prompt change goes through `examples/validate-team.mts` and, for in-app agents, through the ai-quality-evaluator gates.
- Be explicit about ownership, files and the "Never" list, because subagents start fresh.
- Point agents at **verified knowledge** (`knowledge/<name>/`) instead of relying on model memory, and tell them to prefer it.
