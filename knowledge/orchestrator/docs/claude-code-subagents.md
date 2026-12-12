# Claude Code: subagents (the facts the orchestrator relies on)

Source: https://code.claude.com/docs/en/sub-agents (retrieved 2026-12-12)

- **Each subagent runs in its own context window**, with its own system prompt, tool access and permissions. A subagent that isn't a fork **starts fresh** and has to gather context. So **the brief must contain everything** (the goal, files, docs, acceptance criteria and gates).
- **Claude picks subagents by their `description`.** Keep descriptions short. Claude Code warns when the combined descriptions exceed 15,000 tokens.
- **Spawning rules:**
  - When an agent runs as the main thread (`claude --agent orchestrator`), `tools: Agent(a, b), …` **restricts which subagent types it can spawn**.
  - If `Agent` is left out of `tools`, the agent can't spawn subagents.
  - In a subagent definition, listing `Agent` lets it spawn nested subagents (up to a depth limit), but any type list in parentheses is ignored there.
- **`skills:`** preloads the **full content** of the listed skills at startup (the first 32 names). Unlisted skills can still be invoked.
- **`model:`** takes `sonnet`, `opus`, `haiku`, `fable`, a full model ID, or `inherit`.
- Custom subagents spawned from the main conversation **start in the background** by default. Running independent subagents in parallel is a documented pattern ("Research the authentication, database, and API modules in parallel using separate subagents").
- `maxTurns` caps turns. Output that reaches the limit is marked partial, and the subagent can be resumed.
- `isolation: worktree` gives a subagent its own git worktree. Use it when parallel agents might touch the same files.

## FANM rules that follow
- Experts **don't** list `Agent` in `tools`, so they can't spawn others. They hand off through the orchestrator with a `HANDOFF` block.
- The orchestrator's `tools` lists `Agent(<19 names>)`, and that list only takes effect when it runs with `claude --agent orchestrator`.
- One wave starts every ready task at once, and **two agents never write the same file in one wave** (see `examples/waves.mts`).
