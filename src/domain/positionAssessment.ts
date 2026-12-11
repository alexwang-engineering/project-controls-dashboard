import { z } from "zod";

/**
 * Delivery confidence and tolerances for the weekly position.
 *
 * Sources:
 * - IPA, "Delivery Confidence Assessment: guide for review teams": five ratings
 *   (Green, Amber/Green, Amber, Amber/Red, Red). The rating is a judgement made
 *   on evidence, not a calculation, so it is entered by a person with a reason.
 * - GovS 002 Project Delivery v2.1, 7.1: tolerances are set so that no escalation
 *   is needed while performance stays inside them.
 */

export const deliveryConfidenceRatings = [
  "green",
  "amber-green",
  "amber",
  "amber-red",
  "red",
] as const;

export type DeliveryConfidence = (typeof deliveryConfidenceRatings)[number];

export const deliveryConfidenceLabel: Record<DeliveryConfidence, string> = {
  green: "Green",
  "amber-green": "Amber/Green",
  amber: "Amber",
  "amber-red": "Amber/Red",
  red: "Red",
};

/** Short plain-English meaning of each rating, paraphrasing the IPA guide. */
export const deliveryConfidenceMeaning: Record<DeliveryConfidence, string> = {
  green:
    "Delivery to time, cost and quality looks highly likely, with no major issue threatening it.",
  "amber-green":
    "Delivery looks probable, but constant attention is needed so risks do not become major issues.",
  amber:
    "Delivery looks feasible, but significant issues need management attention. They look resolvable.",
  "amber-red":
    "Delivery is in doubt, with major risks or issues in several areas. Urgent action is needed.",
  red: "Delivery looks unachievable. The project may need re-baselining or its viability re-assessed.",
};

export const tolerancesSchema = z
  .object({
    spiLower: z.number().min(0.5).max(1),
    spiUpper: z.number().min(1).max(1.5),
    cpiLower: z.number().min(0.5).max(1),
    cpiUpper: z.number().min(1).max(1.5),
  })
  .strict();

export type Tolerances = z.infer<typeof tolerancesSchema>;

/** Used only until the sponsor records tolerances; shown as "not yet set by the sponsor". */
export const placeholderTolerances: Tolerances = {
  spiLower: 0.95,
  spiUpper: 1.05,
  cpiLower: 0.95,
  cpiUpper: 1.05,
};

export const positionAssessmentInputSchema = z
  .object({
    rating: z.enum(deliveryConfidenceRatings),
    reason: z
      .string()
      .trim()
      .min(20, "Write at least one full sentence on why this rating was given."),
    assessedBy: z.string().trim().min(2, "Enter who made the assessment."),
    assessedOn: z.iso.date(),
    tolerances: tolerancesSchema,
    tolerancesSetBy: z.string().trim().min(2, "Enter who set the tolerances."),
  })
  .strict();

export type PositionAssessmentInput = z.infer<typeof positionAssessmentInputSchema>;

export const positionAssessmentRecordSchema = positionAssessmentInputSchema.extend({
  projectId: z.string().min(1),
  revision: z.number().int().positive(),
  recordedAt: z.iso.datetime(),
});

export type PositionAssessmentRecord = z.infer<typeof positionAssessmentRecordSchema>;

export type ToleranceState = "inside" | "below" | "above" | "unknown";

export function toleranceState(
  value: number | null,
  lower: number,
  upper: number,
): ToleranceState {
  if (value === null || !Number.isFinite(value)) return "unknown";
  if (value < lower) return "below";
  if (value > upper) return "above";
  return "inside";
}
