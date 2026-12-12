# Claude Code: subagent file format

Source: https://code.claude.com/docs/en/sub-agents (retrieved 2026-12-12)

A subagent is a Markdown file with YAML frontmatter. The body is its system prompt. Project subagents live in `.claude/agents/`. Every `.claude/agents/` between the working directory and the repo root is scanned.

| Field | Required | Notes |
|---|---|---|
| `name` | **Yes** | Unique, at most 256 characters, no `:` (reserved for plugins). The filename doesn't have to match. (FANM: we make it match.) |
| `description` | **Yes** | When Claude should delegate. Claude routes on it, so keep it short. There's a warning when all descriptions total more than 15,000 tokens. "Use proactively" phrases encourage delegation. |
| `tools` | No | A comma string or YAML list. If omitted, it inherits all tools. If nothing in the list resolves, the agent usually fails to launch. `Agent(a, b)` restricts spawnable types **only** when the agent runs as the main thread (`claude --agent`). |
| `disallowedTools` | No | Removed from the inherited or listed tools |
| `model` | No | `sonnet`, `opus`, `haiku`, `fable`, a full ID such as `claude-opus-5-5`, or `inherit` |
| `permissionMode` | No | `default`, `acceptEdits`, `auto`, `dontAsk`, `bypassPermissions`, `plan` |
| `maxTurns` | No | Caps agentic turns. The output is marked partial, and the agent can be resumed. |
| `skills` | No | **Preloads the full content** of up to 32 skills. Unlisted skills stay invokable. Skills with `disable-model-invocation: true` can't be preloaded. |
| `mcpServers`, `hooks`, `memory`, `background`, `omitClaudeMd`, `effort`, `isolation` (`worktree`), `color`, `initialPrompt` | No | See the page. `color` takes red, blue, green, yellow, purple, orange, pink or cyan. |

`memory` docs suggest putting knowledge-maintenance instructions directly in the agent's markdown. FANM does this with the **"Before you answer"** section pointing at `knowledge/<name>/`.
