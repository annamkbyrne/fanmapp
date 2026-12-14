// Membership plans shown in the app, and which one to suggest. No payments here: until sign-in and Stripe exist,
// "Save my spot" opens the website's no-payment reservation form (docs/v3-welcome-and-pricing-plan.md §4).
// Prices must match docs/01-use-case-fanm-collective.md ("Pricing to enforce server-side").
import type { Profile } from "../shared/types.ts";
import type { Result as ScoreResult } from "./scorecard.ts";

export type PlanId = "free" | "member" | "founding";
export const PLAN_IDS: PlanId[] = ["free", "member", "founding"];
/** Level Up is by application, so it is listed in "Compare plans" but never suggested. */
export const COMPARE_IDS = ["free", "member", "founding", "levelup"] as const;

export const RESERVE_URL = "https://fanmco.netlify.app/#join";

/**
 * Suggests one plan from business facts only (never identity).
 * Idea stage -> Free. Started -> Member. Growing (steady sales) -> Founding.
 * A Scorecard result, when there is one, is a better signal than the stage answer.
 */
export function recommendPlan(profile: Pick<Profile, "stage"> | null, score?: Pick<ScoreResult, "stage"> | null): PlanId {
  if (score) return score.stage === "idea" ? "free" : score.stage === "loanReady" ? "founding" : "member";
  if (!profile) return "free";
  return profile.stage === "idea" ? "free" : profile.stage === "growing" ? "founding" : "member";
}
