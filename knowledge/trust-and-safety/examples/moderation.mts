// Messaging gate + moderation case state machine.
// Sources: knowledge/trust-and-safety/docs/*.md (Santa Clara Principles 2.0, FANM rules from docs/01)
export type MemberStatus = "pending" | "active" | "suspended";
export type Role = "builder" | "giver";
export type Member = { id: string; status: MemberStatus; role: Role };

// ---- Messaging: DMs only after a Giver accepts; blocks win; pending/suspended can't message ----
export type Graph = { accepted: Set<string>; blocked: Set<string> }; // keys "a->b"
const k = (a: string, b: string) => `${a}->${b}`;
export function canMessage(from: Member, to: Member, g: Graph): { ok: true } | { ok: false; why: string } {
  if (from.status !== "active") return { ok: false, why: "account not active" };
  if (to.status !== "active") return { ok: false, why: "recipient unavailable" };
  if (g.blocked.has(k(to.id, from.id)) || g.blocked.has(k(from.id, to.id))) return { ok: false, why: "recipient unavailable" }; // silent: same text as above
  if (g.accepted.has(k(to.id, from.id)) || g.accepted.has(k(from.id, to.id))) return { ok: true };
  return { ok: false, why: "send a request first" };
}

// ---- Moderation cases ----
export type CaseState = "open" | "actioned" | "dismissed" | "appealed" | "upheld" | "reversed";
export type Detection = "user_report" | "automated" | "moderator";
export type Case = {
  id: string; subjectId: string; contentRef: string; detection: Detection; rule?: string;
  state: CaseState; decidedBy?: string; reviewedBy?: string; reporterId?: string;
  log: { at: string; state: CaseState; by: string; note?: string }[];
};
const NEXT: Record<CaseState, CaseState[]> = {
  open: ["actioned", "dismissed"], actioned: ["appealed"], dismissed: [], appealed: ["upheld", "reversed"], upheld: [], reversed: [],
};

export function transition(c: Case, to: CaseState, by: { id: string; human: boolean }, extra: { rule?: string; note?: string } = {}, at = new Date().toISOString()): Case {
  if (!NEXT[c.state].includes(to)) throw new Error(`illegal transition ${c.state} -> ${to}`);
  if (to !== "appealed" && !by.human) throw new Error("only a human moderator decides (automation may only open cases)");
  if (to === "actioned" && !extra.rule) throw new Error("an action must cite the specific rule");
  if ((to === "upheld" || to === "reversed") && (by.id === c.decidedBy)) throw new Error("appeal must be reviewed by someone not involved in the first decision");
  if ((to === "upheld" || to === "reversed") && !extra.note) throw new Error("appeal result needs reasoning");
  const next: Case = { ...c, state: to, log: [...c.log, { at, state: to, by: by.id, note: extra.note }] };
  if (to === "actioned") { next.rule = extra.rule; next.decidedBy = by.id; }
  if (to === "dismissed") next.decidedBy = by.id;
  if (to === "upheld" || to === "reversed") next.reviewedBy = by.id;
  return next;
}

/** Santa Clara notice: what, which rule, how detected, how to appeal. */
export function notice(c: Case, appealUrl: string) {
  if (c.state !== "actioned") throw new Error("notice is for actioned cases");
  return { content: c.contentRef, rule: c.rule!, detectedBy: c.detection, appeal: appealUrl, appealWithinDays: 14 };
}
/** What the reporter sees about their report (outcome only, no private details). */
export const reporterView = (c: Case) => ({ caseId: c.id, outcome: c.state === "open" ? "in review" : c.state === "dismissed" ? "no rule broken" : "action taken" });
