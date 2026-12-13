import { readFileSync, readdirSync } from "node:fs";
import { join } from "node:path";

export const ROOT = join(import.meta.dirname, "..", "..");
export const FIXED_TODAY = "2026-12-13"; // tests never call Date.now()

export function readText(rel: string): string {
  return readFileSync(join(ROOT, rel), "utf8");
}
export function readJson<T = unknown>(rel: string): T {
  return JSON.parse(readText(rel)) as T;
}
/** Guides with the optional `---\ntopic: x\n---` front matter split off; `text` starts at the "# Title" line. */
export function guides(): { file: string; text: string; topic: string | null }[] {
  const dir = join(ROOT, "content/guides");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => {
      const raw = readFileSync(join(dir, f), "utf8").replace(/\r\n/g, "\n");
      const m = /^---\n([\s\S]*?)\n---\n/.exec(raw);
      const topic = m ? (/^topic:\s*(\S+)/m.exec(m[1] ?? "")?.[1] ?? null) : null;
      return { file: f, text: m ? raw.slice(m[0].length) : raw, topic };
    });
}

/**
 * Banned claim words. Whole words only, case-insensitive:
 *   guarantee / guaranteed / guarantees / guaranteeing, first, only, "#1".
 *
 * Allowlist (removed before matching, each is a documented decision):
 *  - "first-come" / "first come": describes how a program picks applicants. It is a fact about a
 *    process, not a claim that Fanm is first. Nothing in v1 content uses it today, so this
 *    allowance is there only so a correct description is not blocked.
 *  - "first name": a form field, not a claim.
 * Any other use of "first" or "only" (even "first step") fails, so writers reword it. That is
 * intentional: it is cheap to reword and keeps the rule simple to enforce.
 */
export const ALLOWED_PHRASES: RegExp[] = [/\bfirst[- ]come\b/gi, /\bfirst name\b/gi];
export const BANNED = /\bguarantee(?:s|d|ing)?\b|\bfirst\b|\bonly\b|#\s?1\b/gi;

export function bannedHits(text: string): string[] {
  let t = text;
  for (const a of ALLOWED_PHRASES) t = t.replace(a, " ");
  return [...t.matchAll(BANNED)].map((m) => m[0]);
}
