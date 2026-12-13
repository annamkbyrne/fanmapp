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
export function guides(): { file: string; text: string }[] {
  const dir = join(ROOT, "content/guides");
  return readdirSync(dir)
    .filter((f) => f.endsWith(".md"))
    .sort()
    .map((f) => ({ file: f, text: readFileSync(join(dir, f), "utf8") }));
}

/**
 * Banned claim words. Whole words only, case-insensitive:
 *   guarantee / guaranteed / guarantees / guaranteeing, first, only, "#1".
 *
 * Allowlist (removed before matching, each is a documented decision):
 *  - "Saved only on this phone": mandated privacy microcopy.
 *  - "first-come" / "first come": describes how a program picks applicants. It is a fact about a
 *    process, not a claim that Fanm is first. Nothing in v1 content uses it today, so this
 *    allowance is there only so a correct description is not blocked.
 *  - "first name": a form field, not a claim.
 * Any other use of "first" or "only" (even "first step") fails, so writers reword it. That is
 * intentional: it is cheap to reword and keeps the rule simple to enforce.
 */
export const ALLOWED_PHRASES: RegExp[] = [/saved only on this phone/gi, /\bfirst[- ]come\b/gi, /\bfirst name\b/gi];
export const BANNED = /\bguarantee(?:s|d|ing)?\b|\bfirst\b|\bonly\b|#\s?1\b/gi;

export function bannedHits(text: string): string[] {
  let t = text;
  for (const a of ALLOWED_PHRASES) t = t.replace(a, " ");
  return [...t.matchAll(BANNED)].map((m) => m[0]);
}
