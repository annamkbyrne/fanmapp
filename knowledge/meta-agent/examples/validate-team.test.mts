import { test } from "node:test";
import assert from "node:assert/strict";
import { mkdtempSync, mkdirSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { validate, frontmatter } from "./validate-team.mts";

const repo = new URL("../../..", import.meta.url).pathname;

test("the real FANM team definition is valid", () => {
  assert.deepEqual(validate(repo), []);
});

test("a name or model that drifts from docs/agent-brains.md is caught", () => {
  const root = mkdtempSync(join(tmpdir(), "brains-"));
  mkdirSync(join(root, ".claude/agents"), { recursive: true });
  mkdirSync(join(root, ".claude/skills"), { recursive: true });
  mkdirSync(join(root, "docs"), { recursive: true });
  writeFileSync(join(root, ".claude/agents/scout.md"), `---\nname: scout\ndescription: "Ada: finds things."\nmodel: sonnet\n---\n\nYou are **Ada**, the \`scout\` agent.\n\n## Who you are\n**Your brain:** \`sonnet\`.\n`);
  writeFileSync(join(root, "docs/agent-brains.md"), "| `scout` | **Ada** | opus | x | y | [`knowledge/scout/`](../knowledge/scout/) |\n");
  writeFileSync(join(root, "CLAUDE.md"), "`scout`");
  assert.ok(validate(root).some((p) => p.problem === "row for scout doesn't match its file (name, model or knowledge folder)"));
});

test("frontmatter parser reads scalars and lists", () => {
  const r = frontmatter(`---\nname: x\ndescription: "Does y"\nskills:\n  - a\n  - b\n---\nBody\n`)!;
  assert.deepEqual(r.fm, { name: "x", description: "Does y", skills: ["a", "b"] });
  assert.equal(r.body.trim(), "Body");
});

test("a broken team is caught: Agent tool on an expert, unknown skill, missing knowledge and section", () => {
  const root = mkdtempSync(join(tmpdir(), "team-"));
  mkdirSync(join(root, ".claude/agents"), { recursive: true });
  mkdirSync(join(root, ".claude/skills/real-skill"), { recursive: true });
  writeFileSync(join(root, ".claude/skills/real-skill/SKILL.md"), `---\ndescription: "Does a thing"\n---\nSteps\n`);
  writeFileSync(join(root, ".claude/agents/rogue.md"), `---\nname: rogue\ndescription: "x"\nmodel: gpt-9\ntools: Read, Agent\nskills:\n  - real-skill\n  - ghost-skill\n---\n\nYou are rogue.\n\n## You own\n- nothing\n`);
  writeFileSync(join(root, "CLAUDE.md"), "# team\n");
  const problems = validate(root).map((p) => p.problem);
  for (const expected of [
    "unknown model gpt-9", "skill not found: ghost-skill",
    "experts must not have the Agent tool (handoffs go through the orchestrator)",
    "knowledge/rogue/docs/ missing or empty", "missing '## Before you answer' section", "agent rogue not listed",
    "intro must start: You are **Name**, the `agent` agent", "missing",
  ]) assert.ok(problems.includes(expected), expected);
});
