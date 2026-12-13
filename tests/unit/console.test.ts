// Agent Console (demo): path allow/deny rules, the handler, the roster and the client parser. Offline only.
import { readdirSync, readFileSync } from "node:fs";
import { join } from "node:path";
import { describe, expect, it } from "vitest";
import { CONSOLE_AGENTS, DEMO_LABEL, demoReply } from "../../netlify/functions/_lib/console-agents.ts";
import { handleConsole } from "../../netlify/functions/_lib/console-handler.ts";
import { checkPath } from "../../netlify/functions/_lib/console-paths.ts";
import { parseHash, routeHash, tabFor } from "../../src/app/router.ts";
import { parseAgents, parseConsoleEvent } from "../../src/console/console-client.ts";

const ORIGIN = "https://fanm.example";
const deps = (disabled?: string) => ({ getEnv: () => ({ disabled, allowedOrigins: [ORIGIN] }), delayMs: 0 });
const post = (path: string, body: unknown, headers: Record<string, string> = {}) =>
  new Request(`${ORIGIN}${path}`, {
    method: "POST",
    headers: { "content-type": "application/json", "sec-fetch-site": "same-origin", ...headers },
    body: typeof body === "string" ? body : JSON.stringify(body),
  });

async function events(res: Response) {
  const text = await res.text();
  return text.split("\n\n").filter(Boolean).map((block) => {
    const ev = /^event: (.+)$/m.exec(block)![1]!;
    const data = JSON.parse(/^data: (.+)$/m.exec(block)![1]!) as Record<string, unknown>;
    return { ev, data };
  });
}

describe("checkPath", () => {
  it("allows content, public, src and docs", () => {
    for (const p of ["content/microcopy.json", "public/icons/x.png", "src/app/view-home.ts", "docs/README.md"]) expect(checkPath(p).ok).toBe(true);
  });
  it("denies everything on the DENY list, even inside allowed roots", () => {
    for (const p of [
      ".claude/agents/writer.md", ".github/workflows/ci.yml", "netlify/functions/console.mts", "netlify.toml", "scripts/build.mjs",
      "package.json", "package-lock.json", "knowledge/package.json", "public/sw.js", "public/console/index.html", "src/console/view-agents.ts",
      ".env", "src/.env.local", "docs/secret.pem", "content/x.key",
    ]) expect(checkPath(p), p).toMatchObject({ ok: false });
  });
  it("refuses paths outside the allowed roots", () => {
    for (const p of ["README.md", "tests/unit/x.test.ts", "knowledge/README.md"]) expect(checkPath(p).ok).toBe(false);
  });
  it("denies Netlify's own config files in the publish folder", () => {
    for (const p of ["public/_headers", "public/_redirects"]) expect(checkPath(p).ok, p).toBe(false);
  });
  it("matches DENY case-insensitively and on bare folder names", () => {
    for (const p of ["src/.ENV", "public/SW.js", "src/Console/x.ts", "src/Package.json", "public/console", "src/console", "public/Console/x.html", "docs/A.PEM"]) {
      expect(checkPath(p).ok, p).toBe(false);
    }
  });
  it("checks the path exactly as sent: no trimming, no %, no unicode or invisible characters, no trailing slash", () => {
    for (const p of [" src/a.ts", "src/a.ts ", "src/", "src/%2e%2e/netlify.toml", "src/a\u007f.ts", "src/a\u0085.ts", "src/a\u200b.ts", "src/\u202enoisrev.ts", "src/é.ts", "src/a b.ts"]) {
      expect(checkPath(p).ok, JSON.stringify(p)).toBe(false);
    }
  });
  it("refuses tricks: traversal, absolute, backslashes, control chars, empty", () => {
    for (const p of ["src/../netlify/x.ts", "./src/a.ts", "/src/a.ts", "src\\a.ts", "src/a\u0000.ts", "", "src//a.ts", "x".repeat(201), "src/./a.ts"]) {
      expect(checkPath(p).ok, JSON.stringify(p)).toBe(false);
    }
  });
});

describe("roster", () => {
  const files = readdirSync(join(__dirname, "../../.claude/agents")).filter((f) => f.endsWith(".md")).map((f) => f.replace(/\.md$/, ""));
  it("has a demo entry for every agent file, and no extras", () => {
    expect(Object.keys(CONSOLE_AGENTS).sort()).toEqual(files.sort());
  });
  it("uses the same display name as the agent file", () => {
    for (const id of files) {
      const text = readFileSync(join(__dirname, `../../.claude/agents/${id}.md`), "utf8");
      const name = /^description:\s*"?([^:]+):/m.exec(text)![1]!.trim();
      expect(CONSOLE_AGENTS[id]!.name, id).toBe(name);
    }
  });
  it("labels every reply as a sample and never echoes the message", () => {
    for (const id of files) {
      const r = demoReply(id, "please change <script>alert(1)</script> now");
      expect(r.text.startsWith(DEMO_LABEL)).toBe(true);
      expect(r.text).not.toContain("<script>");
    }
  });
  it("proposes a change only when asked for one, and only for agents that propose", () => {
    expect(demoReply("writer", "How would you start?").proposal).toBeUndefined();
    expect(demoReply("writer", "Propose a small change.").proposal).toBeDefined();
    expect(demoReply("orchestrator", "Propose a small change.").proposal).toBeUndefined();
  });
  it("sample proposals show both outcomes: platform agents hit the DENY list, content agents don't", () => {
    for (const [id, a] of Object.entries(CONSOLE_AGENTS)) {
      if (!a.proposal) continue;
      const ok = a.proposal.files.every((f) => checkPath(f.path).ok);
      expect(ok, id).toBe(!["meta-agent", "security-expert", "netlify-engineer"].includes(id));
    }
  });
});

describe("handleConsole", () => {
  it("streams a labeled demo reply", async () => {
    const res = await handleConsole(post("/api/console/chat", { agent: "writer", message: "How would you start?" }), deps());
    expect(res.status).toBe(200);
    expect(res.headers.get("content-type")).toContain("text/event-stream");
    const evs = await events(res);
    expect(evs[0]).toEqual({ ev: "meta", data: { mode: "demo", agent: "writer" } });
    const text = evs.filter((e) => e.ev === "delta").map((e) => e.data["text"]).join("");
    expect(text).toContain(DEMO_LABEL);
    expect(text).toContain("Lena");
    expect(evs.at(-1)!.ev).toBe("done");
    expect(evs.some((e) => e.ev === "proposal")).toBe(false);
  });
  it("sends a proposal with the server's path checks", async () => {
    const evs = await events(await handleConsole(post("/api/console/chat", { agent: "netlify-engineer", message: "fix the headers" }), deps()));
    const p = evs.find((e) => e.ev === "proposal")!.data as { checks: { ok: boolean }[] };
    expect(p.checks).toHaveLength(1);
    expect(p.checks[0]!.ok).toBe(false);
  });
  it("rejects bad requests", async () => {
    expect((await handleConsole(new Request(`${ORIGIN}/api/console/chat`), deps())).status).toBe(405);
    expect((await handleConsole(post("/api/console/nope", {}), deps())).status).toBe(404);
    expect((await handleConsole(post("/api/console/chat", { agent: "writer", message: "hi" }, { "sec-fetch-site": "cross-site" }), deps())).status).toBe(403);
    expect((await handleConsole(post("/api/console/chat", { agent: "writer", message: "hi" }, { "content-type": "text/plain" }), deps())).status).toBe(403);
    expect((await handleConsole(post("/api/console/chat", "{nope"), deps())).status).toBe(400);
    expect((await handleConsole(post("/api/console/chat", "x".repeat(9000)), deps())).status).toBe(413);
    expect((await handleConsole(post("/api/console/chat", { agent: "writer", message: "" }), deps())).status).toBe(400);
    expect((await handleConsole(post("/api/console/chat", { agent: "writer", message: "x".repeat(1001) }), deps())).status).toBe(400);
    expect((await handleConsole(post("/api/console/chat", { agent: "nobody", message: "hi" }), deps())).status).toBe(404);
    expect((await handleConsole(post("/api/console/chat", { agent: "__proto__", message: "hi" }), deps())).status).toBe(404);
    expect((await handleConsole(post("/api/console/chat", [1]), deps())).status).toBe(400);
  });
  it("checks the Origin when Sec-Fetch-Site is missing", async () => {
    const mk = (origin: string) => new Request(`${ORIGIN}/api/console/chat`, { method: "POST", headers: { "content-type": "application/json", origin }, body: JSON.stringify({ agent: "writer", message: "hi" }) });
    expect((await handleConsole(mk("https://evil.example"), deps())).status).toBe(403);
    expect((await handleConsole(mk(ORIGIN), deps())).status).toBe(200);
  });
  it("honors the CONSOLE_DISABLED kill switch", async () => {
    const res = await handleConsole(post("/api/console/chat", { agent: "writer", message: "hi" }), deps("1"));
    expect(res.status).toBe(503);
    expect(((await res.json()) as { error: { code: string } }).error.code).toBe("disabled");
  });
  it("approve is a dry run that never commits", async () => {
    const res = await handleConsole(post("/api/console/approve", { agent: "writer", paths: ["content/microcopy.json"] }), deps());
    expect(res.status).toBe(200);
    expect(await res.json()).toMatchObject({ mode: "demo", committed: false, checks: [{ ok: true }] });
  });
  it("approve re-checks every path on the server and refuses denied ones", async () => {
    const res = await handleConsole(post("/api/console/approve", { agent: "writer", paths: ["content/a.json", "netlify.toml"] }), deps());
    expect(res.status).toBe(422);
    const body = (await res.json()) as { committed: boolean; error: { code: string } };
    expect(body.committed).toBe(false);
    expect(body.error.code).toBe("path_denied");
  });
  it("approve validates its input", async () => {
    expect((await handleConsole(post("/api/console/approve", { agent: "writer", paths: [] }), deps())).status).toBe(400);
    expect((await handleConsole(post("/api/console/approve", { agent: "writer", paths: [1] }), deps())).status).toBe(400);
    expect((await handleConsole(post("/api/console/approve", { agent: "writer", paths: Array(21).fill("src/a.ts") }), deps())).status).toBe(400);
    expect((await handleConsole(post("/api/console/approve", { agent: "x", paths: ["src/a.ts"] }), deps())).status).toBe(404);
  });
});

describe("no live path (tripwire: remove only in the reviewed PR that adds sign-in)", () => {
  const dir = join(__dirname, "../../netlify/functions");
  const files = ["console.mts", ...readdirSync(join(dir, "_lib")).filter((f) => f.startsWith("console-")).map((f) => `_lib/${f}`)];
  it("console code never reads a token, calls Claude or GitHub, or writes to Blobs", () => {
    expect(files.length).toBeGreaterThanOrEqual(4);
    for (const f of files) expect(readFileSync(join(dir, f), "utf8"), f).not.toMatch(/GITHUB_TOKEN|ANTHROPIC_API_KEY|api\.github\.com|@anthropic-ai|getStore\(/);
  });
  it("every Approve answer says nothing was committed", async () => {
    for (const paths of [["src/a.ts"], ["netlify.toml"], ["docs/a.md", "content/b.json"]]) {
      const body = (await (await handleConsole(post("/api/console/approve", { agent: "writer", paths }), deps())).json()) as { committed: boolean };
      expect(body.committed).toBe(false);
    }
  });
  it("the streamed reply never contains the member's message", async () => {
    const secret = "zq-unique-7731 please change this";
    const res = await handleConsole(post("/api/console/chat", { agent: "writer", message: secret }), deps());
    expect(await res.text()).not.toContain("zq-unique-7731");
  });
});

describe("console client", () => {
  it("parses the roster, orchestrator on top, and drops junk", () => {
    const r = parseAgents([{ id: "writer", name: "Lena", job: "j", skills: ["a"] }, { id: "orchestrator", name: "Juno", job: "j" }, { id: 3 }, null]);
    expect(r.map((a) => a.id)).toEqual(["orchestrator", "writer"]);
    expect(r[1]!.skills).toEqual(["a"]);
    expect(() => parseAgents({})).toThrow();
  });
  it("parses events and ignores malformed proposals", () => {
    expect(parseConsoleEvent({ event: "delta", data: '{"text":"hi"}' })).toEqual({ type: "delta", text: "hi" });
    expect(parseConsoleEvent({ event: "done", data: "{}" })).toEqual({ type: "done" });
    expect(parseConsoleEvent({ event: "meta", data: "{}" })).toBeNull();
    expect(parseConsoleEvent({ event: "proposal", data: '{"summary":"s","files":[],"checks":[]}' })).toBeNull();
    const ok = parseConsoleEvent({ event: "proposal", data: JSON.stringify({ summary: "s", files: [{ path: "src/a", before: [], after: ["x"] }], checks: [{ path: "src/a", ok: true, reason: "Allowed." }] }) });
    expect(ok?.type).toBe("proposal");
  });
});

describe("routes", () => {
  it("parses the Agents tab and an agent's chat", () => {
    expect(parseHash("#/agents")).toEqual({ name: "agents" });
    expect(parseHash("#/agents/writer")).toEqual({ name: "agent", id: "writer" });
    expect(routeHash({ name: "agent", id: "writer" })).toBe("#/agents/writer");
    expect(tabFor({ name: "agent", id: "writer" }, null)).toBe("agents");
    expect(tabFor({ name: "agents" }, null)).toBe("agents");
  });
});
