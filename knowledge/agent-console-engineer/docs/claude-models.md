# Claude models: which ID to send

Sources: https://platform.claude.com/docs/en/about-claude/models/overview (retrieved 2026-12-12), and Anthropic's model table in the official Claude API reference (cached 2026-11-03).

| Agent frontmatter `model:` | API model ID | Context | Price in/out per MTok |
|---|---|---|---|
| `opus` (default) | `claude-opus-5-5` | 1M | $4 / $20 |
| `sonnet` | `claude-sonnet-5-5` | 1M | $2 / $10 |
| `haiku` | `claude-haiku-5-5` | 1M | $0.10 / $0.50 (≤100K-token prompts) |
| `fable` (only if asked) | `claude-fable-5-2` | 1M | $8 / $40 |

Rules:
- Use the **exact** ID strings. **Never append a date suffix.**
- The console reads `model:` from `.claude/agents/<name>.md` and maps it with this table in `_lib/models.ts`. An unknown value falls back to `claude-opus-5-5` and logs a warning.
- `inherit` means "use the console default" (`claude-opus-5-5`).
- Live capability lookup: `client.models.retrieve(id)` or `client.models.list()`.
- Sonnet 5.5's effort default is `high`; Opus 5.5's and Haiku 5.5's is `medium`. Always send `output_config.effort` explicitly.
