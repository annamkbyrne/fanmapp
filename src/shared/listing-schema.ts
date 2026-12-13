// Listing schema for content/listings/listings.json.
// Erasable TypeScript only (no enums or namespaces). Business criteria only:
// there are no race, gender or identity fields, and none may be added.
import { z } from "zod";

const kebabId = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
const isoDate = /^\d{4}-\d{2}-\d{2}$/;

/** True for a real calendar date written as YYYY-MM-DD. */
function isRealIsoDate(value: string): boolean {
  if (!isoDate.test(value)) return false;
  const d = new Date(value + "T00:00:00Z");
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === value;
}

const IsoDate = z.string().regex(isoDate).refine(isRealIsoDate, { message: "must be a real date (YYYY-MM-DD)" });

export const ListingSchema = z
  .object({
    id: z.string().regex(kebabId),
    name: z.string().min(3).max(120),
    provider: z.string().min(2).max(120),
    kind: z.enum(["grant", "loan", "competition", "program", "microgrant", "advising", "microloan"]),
    summary: z.string().min(10).max(200),
    amount: z.object({
      min: z.number().min(0).optional(),
      max: z.number().min(0).optional(),
      text: z.string().min(1).max(120),
    }),
    counties: z.array(z.enum(["miami-dade", "broward", "palm-beach"])).min(1),
    // Miami-Dade commission districts 1-13. Only for listings that are Miami-Dade only.
    districts: z.array(z.number().int().min(1).max(13)).min(1).optional(),
    stages: z.array(z.enum(["idea", "started", "growing"])).min(1),
    forProfitOnly: z.boolean(),
    minYearsInBusiness: z.number().min(0).optional(),
    maxEmployees: z.number().int().min(0).optional(),
    // An ISO date (YYYY-MM-DD) or the word "rolling".
    deadline: z.string().refine((v) => v === "rolling" || isRealIsoDate(v), {
      message: 'must be "rolling" or a real ISO date (YYYY-MM-DD)',
    }),
    // Must be 0 to be listed. Never pay to apply.
    applicationFee: z.number().refine((n) => n === 0, { message: "listings with an application fee are not allowed" }),
    sourceUrl: z.string().url().regex(/^https:\/\//),
    lastCheckedAt: IsoDate,
    // Always false in v1. Only staff can verify, and not through this file.
    verified: z.literal(false),
    needs: z.array(z.enum(["money", "people", "skills"])).min(1),
    notes: z.string().max(600).optional(),
    // What it costs her, in plain words (fees, interest). Shown as "Cost" on the card.
    costText: z.string().min(1).max(160).optional(),
    // A short, exact quote from the official page. Shown as "In the provider's words".
    providerWords: z.string().min(10).max(700).optional(),
    // How far the program reaches beyond South Florida. Shown as a tag.
    reach: z.enum(["local", "florida", "national"]).optional(),
    // A made-up listing for the class demo. Always labeled "Sample" and never links out as if real.
    sample: z.literal(true).optional(),
  })
  .refine((l) => l.sample !== true || l.sourceUrl.startsWith("https://fanmco.netlify.app/"), {
    message: "sample listings must point to the FANM website, never to a real funder",
    path: ["sourceUrl"],
  })
  .refine((l) => l.districts === undefined || (l.counties.length === 1 && l.counties[0] === "miami-dade"), {
    message: "districts apply only to Miami-Dade-only listings",
    path: ["districts"],
  })
  .refine((l) => l.amount.min === undefined || l.amount.max === undefined || l.amount.min <= l.amount.max, {
    message: "amount.min must not be more than amount.max",
    path: ["amount"],
  });

export const ListingsSchema = z.array(ListingSchema);

export type Listing = z.infer<typeof ListingSchema>;
