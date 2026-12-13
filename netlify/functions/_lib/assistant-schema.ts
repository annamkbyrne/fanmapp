// Request schema for POST /api/assistant. Strict: unknown keys are rejected, and
// there are no identity or demographic fields. Business criteria only.
import { z } from "zod";

export const MAX_QUESTION_CHARS = 500;

export const ProfileSchema = z
  .strictObject({
    county: z.enum(["miami-dade", "broward", "palm-beach"]),
    district: z.number().int().min(1).max(13).optional(),
    stage: z.enum(["idea", "started", "growing"]),
    forProfit: z.boolean(),
    needs: z.array(z.enum(["money", "people", "skills"])).max(3),
    yearsInBusiness: z.number().min(0).max(150).optional(),
    employees: z.number().int().min(0).max(100000).optional(),
  })
  .refine((p) => p.district === undefined || p.county === "miami-dade", {
    message: "district applies only to miami-dade",
    path: ["district"],
  });

export const AssistantRequestSchema = z.strictObject({
  listingId: z.string().min(1).max(100),
  question: z.string().trim().min(1).max(MAX_QUESTION_CHARS),
  profile: ProfileSchema,
  deviceId: z.uuid(),
});

export type Profile = z.infer<typeof ProfileSchema>;
export type AssistantRequest = z.infer<typeof AssistantRequestSchema>;
