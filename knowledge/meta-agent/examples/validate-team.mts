// Validates the FANM team definition against the Claude Code docs and our own conventions.
// Usage: node meta-agent/examples/validate-team.mts [repoRoot]   (from knowledge/)
import { readFileSync, readdirSync, existsSync, statSync } from "node:fs";
import { join } from "node:path";

export type Problem = { file: string; problem: string };
const MODELS = new Set(["sonnet", "opus", "haiku", "fable", "inherit"]);
const COLORS = new Set(["red", "blue", "green", "yellow", "purple", "orange", "pink", "cyan"]);

export function frontmatter(text: string): { fm: Record<string, any>; body: string } | null {
  const m = text.match(/^---\n([\s\S]*?)\n---\n?([\s\S]*)$/);
  if (!m) return null;
  const fm: Record<string, any> = {}; let listKey: string | null = null;
  for (const line of m[1].split("\n")) {
    const item = line.match(/^\s+-\s+(.*)$/);
    if (item && listKey) { fm[listKey].push(item[1].trim()); continue; }
    const kv = line.match(/^([A-Za-z_-]+):\s*(.*)$/);
    if (!kv) continue;
    const [, k, v] = kv;
    if (v === "") { fm[k] = []; listKey = k; } else { fm[k] = v.replace(/^"(.*)"$/, "$1"); listKey = null; }
  }
  return { fm, body: m[2] };
}

export function validate(root: string): Problem[] {
  const out: Problem[] = [];
  const agentsDir = join(root, ".claude/agents"), skillsDir = join(root, ".claude/skills"), kDir = join(root, "knowledge");
  const skills = new Set(readdirSync(skillsDir).filter((d) => statSync(join(skillsDir, d)).isDirectory()));
  for (const s of skills) {
    const p = join(skillsDir, s, "SKILL.md");
    if (!existsSync(p)) { out.push({ file: p, problem: "missing SKILL.md" }); continue; }
    const text = readFileSync(p, "utf8"), parsed = frontmatter(text);
    if (!parsed) { out.push({ file: p, problem: "no frontmatter" }); continue; }
    const listing = `${parsed.fm.description ?? ""} ${parsed.fm.when_to_use ?? ""}`;
    if (!parsed.fm.description) out.push({ file: p, problem: "no description" });
    if (listing.length > 1536) out.push({ file: p, problem: `description+when_to_use is ${listing.length} chars (> 1,536, truncated)` });
    if (text.split("\n").length > 500) out.push({ file: p, problem: "SKILL.md over 500 lines" });
  }
  const brainsPath = join(root, "docs/agent-brains.md");
  const brains = existsSync(brainsPath) ? readFileSync(brainsPath, "utf8") : null;
  if (brains === null) out.push({ file: "docs/agent-brains.md", problem: "missing" });
  const agents = readdirSync(agentsDir).filter((f) => f.endsWith(".md"));
  const names = new Set<string>();
  for (const f of agents) {
    const p = join(agentsDir, f), parsed = frontmatter(readFileSync(p, "utf8"));
    if (!parsed) { out.push({ file: p, problem: "no frontmatter" }); continue; }
    const { fm, body } = parsed, name: string = fm.name;
    if (!name) out.push({ file: p, problem: "missing name" });
    if (!fm.description) out.push({ file: p, problem: "missing description" });
    if (name && name.includes(":")) out.push({ file: p, problem: "name contains ':'" });
    if (name && `${name}.md` !== f) out.push({ file: p, problem: `filename should be ${name}.md` });
    if (names.has(name)) out.push({ file: p, problem: "duplicate name" }); names.add(name);
    if (fm.model && !MODELS.has(fm.model) && !/^claude-/.test(fm.model)) out.push({ file: p, problem: `unknown model ${fm.model}` });
    if (fm.color && !COLORS.has(fm.color)) out.push({ file: p, problem: `unknown color ${fm.color}` });
    const listed: string[] = Array.isArray(fm.skills) ? fm.skills : [];
    if (listed.length > 32) out.push({ file: p, problem: "more than 32 preloaded skills" });
    for (const s of listed) if (!skills.has(s)) out.push({ file: p, problem: `skill not found: ${s}` });
    const tools = String(fm.tools ?? "");
    if (name !== "orchestrator" && /\bAgent\b/.test(tools)) out.push({ file: p, problem: "experts must not have the Agent tool (handoffs go through the orchestrator)" });
    // FANM: per-agent knowledge, and the instruction to use it first
    const kd = join(kDir, name ?? "");
    for (const sub of ["docs", "examples"]) {
      const d = join(kd, sub);
      if (!existsSync(d) || readdirSync(d).length === 0) out.push({ file: p, problem: `knowledge/${name}/${sub}/ missing or empty` });
    }
    if (existsSync(join(kd, "docs"))) for (const doc of readdirSync(join(kd, "docs"))) {
      if (!/https?:\/\/|`docs\/0\d/.test(readFileSync(join(kd, "docs", doc), "utf8"))) out.push({ file: join(kd, "docs", doc), problem: "reference note has no source link" });
    }
    // Personality and brain: a first name, a "Who you are" section, and a matching row in docs/agent-brains.md
    const named = body.match(/^You are \*\*([^*]+)\*\*, the `([^`]+)` agent/m);
    if (!named || named[2] !== name) out.push({ file: p, problem: "intro must start: You are **Name**, the `agent` agent" });
    else {
      if (!String(fm.description ?? "").startsWith(`${named[1]}:`)) out.push({ file: p, problem: `description must start with "${named[1]}:"` });
      if (!body.includes("## Who you are") || !body.includes("**Your brain:**")) out.push({ file: p, problem: "missing '## Who you are' section with **Your brain:**" });
      if (brains !== null) {
        const row = brains.split("\n").find((l) => l.startsWith(`| \`${name}\` |`));
        const cells = row?.split("|").map((c) => c.trim());
        if (!row) out.push({ file: "docs/agent-brains.md", problem: `no row for ${name}` });
        else if (cells![2] !== `**${named[1]}**` || cells![3] !== fm.model || !cells![6].includes(`knowledge/${name}/`))
          out.push({ file: "docs/agent-brains.md", problem: `row for ${name} doesn't match its file (name, model or knowledge folder)` });
      }
    }
    const bya = body.match(/## Before you answer\n([\s\S]*?)(\n## |$)/);
    if (!bya) out.push({ file: p, problem: "missing '## Before you answer' section" });
    else if (!bya[1].includes(`knowledge/${name}/`) || !/prefer/i.test(bya[1])) out.push({ file: p, problem: "Before you answer must point at its knowledge folder and say to prefer it over memory" });
  }
  // CLAUDE.md agent table lists every agent
  const claudeMd = readFileSync(join(root, "CLAUDE.md"), "utf8");
  for (const n of names) if (!claudeMd.includes(`\`${n}\``)) out.push({ file: "CLAUDE.md", problem: `agent ${n} not listed` });
  return out;
}

if (import.meta.url === `file://${process.argv[1]}`) {
  const root = process.argv[2] ?? new URL("../../..", import.meta.url).pathname;
  const problems = validate(root);
  for (const x of problems) console.log(`${x.file}: ${x.problem}`);
  console.log(problems.length ? `${problems.length} problem(s)` : "team definition valid");
  process.exit(problems.length ? 1 : 0);
}
