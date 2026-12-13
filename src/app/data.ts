// Loads the build's JSON from /data/*. Responses are cached in memory, and the service worker
// serves /data/* stale-while-revalidate, so these also work offline once seen.
import type { Listing } from "../shared/types.ts";
import type { Messages } from "./i18n.ts";

export type Guide = { slug: string; title: string; summary: string; topic: string; minutes: number; html: string };

async function getJson(url: string): Promise<unknown> {
  const res = await fetch(url, { headers: { accept: "application/json" } });
  if (!res.ok) throw new Error(`${url} ${res.status}`);
  return res.json();
}

function isListing(x: unknown): x is Listing {
  if (typeof x !== "object" || x === null) return false;
  const o = x as Record<string, unknown>;
  return (
    typeof o["id"] === "string" &&
    typeof o["name"] === "string" &&
    typeof o["provider"] === "string" &&
    typeof o["kind"] === "string" &&
    typeof o["deadline"] === "string" &&
    typeof o["sourceUrl"] === "string" &&
    Array.isArray(o["counties"]) &&
    Array.isArray(o["stages"]) &&
    typeof o["applicationFee"] === "number"
  );
}

export function parseListings(raw: unknown): Listing[] {
  if (!Array.isArray(raw)) throw new Error("listings must be an array");
  return raw.filter(isListing);
}

export function parseGuides(raw: unknown): Guide[] {
  if (!Array.isArray(raw)) throw new Error("guides must be an array");
  return raw.filter(
    (g): g is Guide =>
      typeof g === "object" && g !== null && typeof g.slug === "string" && typeof g.title === "string" && typeof g.html === "string",
  ).map((g) => ({
    slug: g.slug,
    title: g.title,
    summary: typeof g.summary === "string" ? g.summary : "",
    topic: typeof g.topic === "string" ? g.topic : "funding",
    minutes: typeof g.minutes === "number" && g.minutes > 0 ? Math.round(g.minutes) : 1,
    html: g.html,
  }));
}

let listingsP: Promise<Listing[]> | null = null;
let guidesP: Promise<Guide[]> | null = null;

/** A failed load is not cached, so Try again really retries. */
export function getListings(): Promise<Listing[]> {
  listingsP ??= getJson("/data/listings.json").then(parseListings).catch((e: unknown) => {
    listingsP = null;
    throw e;
  });
  return listingsP;
}

export function getGuides(): Promise<Guide[]> {
  guidesP ??= getJson("/data/guides.json").then(parseGuides).catch((e: unknown) => {
    guidesP = null;
    throw e;
  });
  return guidesP;
}

export async function getMessages(): Promise<Messages> {
  const raw = await getJson("/data/microcopy.json");
  if (typeof raw !== "object" || raw === null) throw new Error("bad microcopy");
  const out: Messages = {};
  for (const [k, v] of Object.entries(raw)) if (typeof v === "string") out[k] = v;
  return out;
}
