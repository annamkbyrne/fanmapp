// _lib/auth.ts + _lib/csrf.ts (core). OWASP Session Management + CSRF cheat sheets.
import { createHmac, randomBytes, timingSafeEqual } from "node:crypto";

export const COOKIE = "__Host-fanm_console";
export const IDLE_MS = 15 * 60_000, ABSOLUTE_MS = 8 * 3_600_000;

export type Session = { id: string; createdAt: number; lastSeen: number; confirmedAt: number };

const sign = (v: string, secret: string) => createHmac("sha256", secret).update(v).digest("base64url");

export function newSessionId(): string { return randomBytes(32).toString("base64url"); } // 256 bits ≥ OWASP's 64

export function sessionCookie(id: string, secret: string): string {
  return `${COOKIE}=${id}.${sign(id, secret)}; Path=/; Secure; HttpOnly; SameSite=Strict; Max-Age=${ABSOLUTE_MS / 1000}`;
}

export function readSessionId(req: Request, secret: string): string | null {
  const raw = req.headers.get("cookie")?.split(/;\s*/).find((c) => c.startsWith(COOKIE + "="))?.slice(COOKIE.length + 1);
  if (!raw) return null;
  const [id, mac] = raw.split(".");
  if (!id || !mac) return null;
  const a = Buffer.from(mac), b = Buffer.from(sign(id, secret));
  return a.length === b.length && timingSafeEqual(a, b) ? id : null;
}

export function sessionState(s: Session, now = Date.now()): "valid" | "idle-expired" | "absolute-expired" {
  if (now - s.createdAt > ABSOLUTE_MS) return "absolute-expired";
  if (now - s.lastSeen > IDLE_MS) return "idle-expired";
  return "valid";
}

export function needsReconfirm(s: Session, now = Date.now()) { return now - s.confirmedAt > 10 * 60_000; }

/** Returns null if the request may change state, else a reason. Run on every non-GET console call. */
export function csrfCheck(req: Request, siteUrl: string): string | null {
  if (["GET", "HEAD", "OPTIONS"].includes(req.method)) return null;
  const site = req.headers.get("sec-fetch-site");
  if (site && site !== "same-origin") return "cross-site request";
  if (!site && req.headers.get("origin") !== new URL(siteUrl).origin) return "origin mismatch";
  if (req.headers.get("x-console-request") !== "1") return "missing X-Console-Request header";
  return null;
}
