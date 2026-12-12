// Pure entitlement rules. No Stripe or I/O here, so every rule is unit-testable.
// Source of truth: knowledge/payments-membership-engineer/docs/fanm-membership-rules.md (from docs/01).
export type Tier = "free" | "member" | "founding" | "circle" | "gift";
export type Member = { tier: Tier; status: "active" | "trialing" | "past_due" | "canceled" | "none"; readinessScore: number; assistantUsedThisMonth: number; pastDueSince?: Date };
export type Action = "assistant.ask" | "grantWriting.buy" | "shortlist.save";
export type Decision = { allow: true } | { allow: false; reason: "quota" | "readiness" | "payment" ; next: string };

export const FREE_ASSISTANT_PER_MONTH = 3;
export const GRANT_WRITING_MIN_SCORE = 50;
export const FOUNDING_CAP = 100;
export const PAST_DUE_GRACE_DAYS = 7; // FANM choice while Stripe Smart Retries run

export function effectiveTier(m: Member, now = new Date()): Tier {
  if (m.tier === "free") return "free";
  if (m.status === "active" || m.status === "trialing") return m.tier;
  if (m.status === "past_due" && m.pastDueSince && now.getTime() - m.pastDueSince.getTime() < PAST_DUE_GRACE_DAYS * 864e5) return m.tier;
  return "free";
}

export function can(m: Member, action: Action, now = new Date()): Decision {
  const tier = effectiveTier(m, now);
  switch (action) {
    case "shortlist.save":
      return { allow: true };
    case "assistant.ask":
      if (tier !== "free") return { allow: true }; // Member and above: unlimited
      return m.assistantUsedThisMonth < FREE_ASSISTANT_PER_MONTH
        ? { allow: true }
        : { allow: false, reason: m.tier !== "free" ? "payment" : "quota", next: m.tier !== "free" ? "Update your card to keep unlimited help." : "You've used your 3 free questions this month. Members get unlimited." };
    case "grantWriting.buy":
      // The gate is readiness (business criteria), not tier. Never a promise of an award.
      return m.readinessScore >= GRANT_WRITING_MIN_SCORE
        ? { allow: true }
        : { allow: false, reason: "readiness", next: `Finish your checklist steps to reach a readiness score of ${GRANT_WRITING_MIN_SCORE}.` };
  }
}

/** Atomic Founding seat claim. `store.incrementIfBelow` must be atomic in the real store
 *  (e.g. a single SQL UPDATE … WHERE taken < cap RETURNING). Called only from the verified webhook. */
export async function claimFoundingSeat(store: { incrementIfBelow(cap: number): Promise<number | null> }) {
  const seat = await store.incrementIfBelow(FOUNDING_CAP);
  return seat === null ? { ok: false as const, offer: "member" as const } : { ok: true as const, seat };
}
