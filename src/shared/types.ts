// Shared types for the FANM v1 app (browser bundle and Netlify Functions).
// Contract: docs/v1-plan.md ("Data", "Matching") and ADR 1 (device-only data).
// Erasable TypeScript only: no enums or namespaces, `import type`, `.ts` extensions.
//
// Profile holds business facts only. It has NO identity or demographic fields
// (name, email, race, ethnicity, gender, age, nationality, ...) and none may be
// added without a new ADR, compliance-guardian review and the project lead's approval.
import type { Listing } from "./listing-schema.ts";

export type { Listing };

export type County = "miami-dade" | "broward" | "palm-beach";
export type Stage = "idea" | "started" | "growing";
export type Need = "money" | "people" | "skills";

export type Profile = {
  county: County;
  /** Miami-Dade commission district 1-13, only when county is "miami-dade". */
  district?: number;
  stage: Stage;
  /** Asked as part of the stage question; default true. */
  forProfit: boolean;
  needs: Need[];
  /** Optional, from the Me tab. */
  yearsInBusiness?: number;
  /** Optional, from the Me tab. */
  employees?: number;
};

export type ShortlistStage = "saved" | "applying" | "submitted" | "funded" | "declined";

export type ShortlistItem = {
  listingId: string;
  stage: ShortlistStage;
  /** ISO timestamp. */
  updatedAt: string;
};

/** "eligible": every business criterion checks out. "check": she needs to confirm one or more. */
export type Fit = "eligible" | "check";

export type MatchResult = {
  listing: Listing;
  fit: Fit;
  reasons: string[];
};

// localStorage keys (all values are JSON). Version suffix changes only with a migration.
export const PROFILE_KEY = "fanm.profile.v1";
export const SHORTLIST_KEY = "fanm.shortlist.v1";
export const DEVICE_ID_KEY = "fanm.deviceId.v1";
export const INSTALL_DISMISSED_AT_KEY = "fanm.installDismissedAt.v1";
export const SCORECARD_KEY = "fanm.scorecard.v1";
export const VILLAGE_KEY = "fanm.village.v1";

export const STORAGE_KEYS = {
  profile: PROFILE_KEY,
  shortlist: SHORTLIST_KEY,
  deviceId: DEVICE_ID_KEY,
  installDismissedAt: INSTALL_DISMISSED_AT_KEY,
  scorecard: SCORECARD_KEY,
  village: VILLAGE_KEY,
} as const;
