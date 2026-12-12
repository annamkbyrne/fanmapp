// Headers and helpers for the Monday email (RFC 8058 one-click + Gmail bulk-sender rules).
// Sources: knowledge/api-integration-expert/docs/email-deliverability.md
import { createHmac, timingSafeEqual } from "node:crypto";

const b64url = (b: Buffer) => b.toString("base64url");

/** Opaque, signed token: identifies member + list without cookies or login (RFC 8058 §3.1). */
export function unsubscribeToken(memberId: string, list: string, secret: string): string {
  const payload = b64url(Buffer.from(JSON.stringify({ m: memberId, l: list })));
  const sig = b64url(createHmac("sha256", secret).update(payload).digest());
  return `${payload}.${sig}`;
}
export function readUnsubscribeToken(token: string, secret: string): { memberId: string; list: string } | null {
  const [payload, sig] = token.split(".");
  if (!payload || !sig) return null;
  const want = createHmac("sha256", secret).update(payload).digest();
  const got = Buffer.from(sig, "base64url");
  if (got.length !== want.length || !timingSafeEqual(got, want)) return null;
  const { m, l } = JSON.parse(Buffer.from(payload, "base64url").toString());
  return { memberId: m, list: l };
}

export function listHeaders(opts: { baseUrl: string; memberId: string; list: string; secret: string; mailto?: string }) {
  const url = `${opts.baseUrl}/api/unsubscribe?t=${unsubscribeToken(opts.memberId, opts.list, opts.secret)}`;
  if (!url.startsWith("https://")) throw new Error("RFC 8058 requires an HTTPS unsubscribe URI");
  const values = [`<${url}>`];
  if (opts.mailto) values.push(`<mailto:${opts.mailto}?subject=unsubscribe>`);
  return {
    "List-Unsubscribe": values.join(", "),
    "List-Unsubscribe-Post": "List-Unsubscribe=One-Click",
    // Reminder for the sender config: DKIM must sign both headers above.
  };
}

/** Handler logic for POST /api/unsubscribe. GET must never unsubscribe (link scanners prefetch). */
export async function handleUnsubscribe(req: Request, secret: string, optOut: (m: string, l: string) => Promise<void>) {
  if (req.method !== "POST") return new Response("Use the button on this page to unsubscribe.", { status: 200 });
  const t = new URL(req.url).searchParams.get("t") ?? "";
  const who = readUnsubscribeToken(t, secret);
  if (!who) return new Response("Link not valid", { status: 400 });
  const body = await req.text();
  if (body.trim() !== "List-Unsubscribe=One-Click" && !body.includes("confirm=1")) return new Response("Bad request", { status: 400 });
  await optOut(who.memberId, who.list); // idempotent; honored at once (Gmail: within 2 days; CAN-SPAM: 10 business days)
  return new Response(null, { status: 204 });
}

/** Minimal DMARC record check (tags per RFC 7489 §6.3). */
export function checkDmarc(record: string): { ok: boolean; problems: string[]; policy?: string } {
  const tags = Object.fromEntries(record.split(";").map((p) => p.trim()).filter(Boolean).map((p) => {
    const i = p.indexOf("="); return [p.slice(0, i).trim().toLowerCase(), p.slice(i + 1).trim()];
  }));
  const problems: string[] = [];
  if (tags.v !== "DMARC1") problems.push("first tag must be v=DMARC1");
  if (!["none", "quarantine", "reject"].includes(tags.p)) problems.push("p must be none, quarantine or reject");
  if (!tags.rua) problems.push("add rua=mailto:… so you receive aggregate reports");
  return { ok: problems.length === 0, problems, policy: tags.p };
}
