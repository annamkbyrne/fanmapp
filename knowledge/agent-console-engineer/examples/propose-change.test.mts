import { test } from "node:test";
import assert from "node:assert/strict";
import { checkPath, validateProposal, PROPOSE_CHANGE_TOOL } from "./propose-change.mts";

test("tool is strict with a closed schema (no forced tool_choice needed)", () => {
  assert.equal(PROPOSE_CHANGE_TOOL.strict, true);
  assert.equal(PROPOSE_CHANGE_TOOL.input_schema.additionalProperties, false);
});

test("allowed paths pass", () => {
  for (const p of ["content/guides/a.md", "docs/x.md", "src/pages/feed.ts", "public/img/logo.svg"]) assert.equal(checkPath(p), null, p);
});

test("DENY list wins, traversal and absolute paths are rejected", () => {
  const bad = ["netlify/functions/console-approve.mts", "netlify.toml", ".claude/agents/writer.md", ".github/workflows/ci.yml",
    "public/sw.js", "public/console/index.html", "package.json", "content/.env", "content/../netlify.toml",
    "./content/a.md", "content//a.md", "/etc/passwd", "C:\\x", "content/a\0.md", "README.md", "src/certs/server.pem"];
  for (const p of bad) assert.notEqual(checkPath(p), null, p);
});

test("whole proposal: secrets, extra fields and oversize content are rejected", () => {
  assert.equal(validateProposal({ summary: "Fix typo", edits: [{ path: "content/a.md", content: "hello" }] }).ok, true);
  const leak = validateProposal({ summary: "x", edits: [{ path: "content/a.md", content: "key=sk-ant-api03-AAAAAAAAAAAAAAAA" }] });
  assert.equal(leak.ok, false);
  assert.equal(validateProposal({ summary: "x", edits: [{ path: "content/a.md", content: "x", mode: "100755" }] }).ok, false);
  assert.equal(validateProposal({ summary: "x", edits: [{ path: "content/a.md", content: "a".repeat(201 * 1024) }] }).ok, false);
});
