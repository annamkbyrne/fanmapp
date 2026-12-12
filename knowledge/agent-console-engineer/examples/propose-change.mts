// _lib/proposals.ts (core). The strict tool definition and the server-side validator that runs
// when the proposal is created AND again inside console-approve.
import { z } from "zod";

export const PROPOSE_CHANGE_TOOL = {
  name: "propose_change",
  description: "Propose file edits for human review. Nothing is committed until a person clicks Approve. Only content/, public/, src/ and docs/ may change.",
  strict: true,
  input_schema: {
    type: "object", additionalProperties: false, required: ["summary", "edits"],
    properties: {
      summary: { type: "string", description: "One or two sentences on what changes and why." },
      edits: { type: "array", items: { type: "object", additionalProperties: false, required: ["path", "content"],
        properties: { path: { type: "string" }, content: { type: "string" } } } },
    },
  },
} as const;

const ALLOW = [/^content\//, /^public\//, /^src\//, /^docs\//];
const DENY = [/^\.claude\//, /^\.github\//, /^netlify\//, /^netlify\.toml$/, /^scripts\//, /(^|\/)package(-lock)?\.json$/,
  /(^|\/)(pnpm-lock\.yaml|yarn\.lock)$/, /^public\/sw\.js$/, /^public\/console\//, /(^|\/)\.env/, /\.pem$/, /\.key$/];
const SECRET = /(sk-ant-[A-Za-z0-9_-]{10,}|ghp_[A-Za-z0-9]{20,}|github_pat_[A-Za-z0-9_]{20,}|sk_live_[A-Za-z0-9]{10,}|-----BEGIN [A-Z ]*PRIVATE KEY-----)/;
const MAX_FILES = 20, MAX_FILE = 200 * 1024, MAX_TOTAL = 1024 * 1024;

const Input = z.object({
  summary: z.string().min(1).max(500),
  edits: z.array(z.object({ path: z.string(), content: z.string() }).strict()).min(1).max(MAX_FILES),
}).strict();

export function checkPath(p: string): string | null {
  if (!p || p.includes("\0") || p.includes("\\")) return "invalid characters";
  if (p.startsWith("/") || /^[A-Za-z]:/.test(p)) return "absolute path";
  if (p.split("/").some((s) => s === "" || s === "." || s === "..")) return "path traversal or empty segment";
  if (DENY.some((r) => r.test(p))) return "denied path";
  if (!ALLOW.some((r) => r.test(p))) return "not in allow-list";
  return null;
}

export function validateProposal(raw: unknown): { ok: true; value: z.infer<typeof Input> } | { ok: false; errors: string[] } {
  const parsed = Input.safeParse(raw);
  if (!parsed.success) return { ok: false, errors: parsed.error.issues.map((i) => `${i.path.join(".")}: ${i.message}`) };
  const errors: string[] = [];
  let total = 0;
  for (const e of parsed.data.edits) {
    const why = checkPath(e.path); if (why) errors.push(`${e.path}: ${why}`);
    const size = Buffer.byteLength(e.content, "utf8"); total += size;
    if (size > MAX_FILE) errors.push(`${e.path}: larger than 200 KB`);
    if (SECRET.test(e.content)) errors.push(`${e.path}: looks like it contains a secret`);
  }
  if (total > MAX_TOTAL) errors.push("proposal larger than 1 MB");
  return errors.length ? { ok: false, errors } : { ok: true, value: parsed.data };
}
