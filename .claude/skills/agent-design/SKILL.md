---
name: agent-design
description: "Write, test and improve Claude Code subagents and skills for this repo (.claude/agents, .claude/skills), plus system prompts for in-app and Agent Console agents. Use when creating or tuning an agent or skill."
when_to_use: "Led by meta-agent; shared with agent-console-engineer, api-integration-expert, writer, content-curator, ai-quality-evaluator. Roster skill S3."
---

# Agent and skill design

## Subagent files (`.claude/agents/<name>.md`)
- The YAML frontmatter must start on line 1. Required: `name` (kebab-case, no `:`) and `description` (when to delegate). Optional fields used here: `tools`, `model` (`opus` | `sonnet` | `haiku` | `inherit`), `skills`, `memory`, `color`, `effort`.
- **Field names must match the docs exactly** (camelCase for multi-word fields). Claude Code silently ignores unknown fields.
- `skills:` preloads the **full** skill content at startup, up to 32 skills. Skills with `disable-model-invocation: true` can't be preloaded.
- Only the orchestrator gets the `Agent` tool. Experts don't, so they **can't spawn each other**, and all handoffs go through the orchestrator.
- The Agent Console shows `name`, `model` and `description` as the agent's personality, so keep `description` to one or two vivid, accurate sentences.
- **Every agent has a first name and a personality.** The description starts with `Name: `, the intro says `You are **Name**, the \`agent\` agent`, and a `## Who you are` section (before "Before you answer") gives traits, a short personality paragraph, a sample line in the agent's voice and **Your brain** (the model and why).
- **Pick the model by risk and difficulty.** Use `opus` for hard reasoning and costly mistakes (planning, architecture, security, the commit path, money, the team's own prompts). Use `sonnet` for strong everyday engineering and design. Use `haiku` only for small, well-defined, low-risk jobs. Record the choice and the reason in `docs/agent-brains.md`. `validate-team.mts` checks that the doc matches the agent files.

## Skill files (`.claude/skills/<name>/SKILL.md`)
- Frontmatter: `name` (matches the folder), `description` (key use case first; description plus `when_to_use` is capped at 1,536 characters in the listing).
- Keep SKILL.md under 500 lines. Put long references in sibling files and link to them.
- Write skills as checklists and rules, not essays. Every skill must be useful when injected into an agent's context.

## Prompt-writing rules
- State the role, what it owns, what it never does, its inputs, and its exact output format (the HANDOFF block).
- Prefer concrete rules over adjectives. Avoid all-caps shouting. Give the reason behind each rule.
- Name the docs to read. Name the review gates.

## Improving agents
1. Collect evidence: handoffs, review comments, failed gates, repeated questions.
2. Make one change per revision. Record why in the commit message.
3. Re-run a representative task and compare.
4. Retire agents that overlap; merge skills that duplicate.

## Boundary
`.claude/**` is on the Agent Console's DENY list. Agent and skill changes go through a normal pull request reviewed by the project lead, never through the console's Approve button.
