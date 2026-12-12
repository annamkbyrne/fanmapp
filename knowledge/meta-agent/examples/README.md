# Meta-agent's examples

| File | What it shows |
|---|---|
| `validate-team.mts` + test | Validates the **real** `.claude/` folder against the Claude Code docs and FANM conventions: required fields, model and color values, preloaded skills that exist (≤ 32), skill listing ≤ 1,536 characters, SKILL.md ≤ 500 lines, no `Agent` tool on experts, a knowledge folder with sourced notes and examples for every agent, the "Before you answer" section, and every agent listed in CLAUDE.md. The test also proves it catches a broken team. |
| `agent-template.md` | The template and checklist for adding an agent |

Run: `cd knowledge && node meta-agent/examples/validate-team.mts` (CLI) · `node --test meta-agent/examples/validate-team.test.mts`
