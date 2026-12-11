import { z } from "zod";

/**
 * NEC4 Engineering and Construction Contract, clause 15 (early warnings).
 *
 * The Contractor and the Project Manager give an early warning as soon as either
 * becomes aware of a matter which could increase the Prices, delay Completion,
 * delay meeting a Key Date, or impair the performance of the works in use.
 * The Project Manager enters each matter in the Early Warning Register, holds
 * early warning meetings, and issues the revised register after each meeting.
 */

export const earlyWarningEffects = [
  "increase-prices",
  "delay-completion",
  "delay-key-date",
  "impair-performance",
] as const;

export type EarlyWarningEffect = (typeof earlyWarningEffects)[number];

export const earlyWarningEffectLabel: Record<EarlyWarningEffect, string> = {
  "increase-prices": "increase the Prices",
  "delay-completion": "delay Completion",
  "delay-key-date": "delay a Key Date",
  "impair-performance": "impair the works in use",
};

export const earlyWarningSchema = z
  .object({
    id: z.string().trim().regex(/^EW-\d{1,4}$/, "Use the form EW-12."),
    matter: z.string().trim().min(10, "Describe the matter in a sentence."),
    effects: z
      .array(z.enum(earlyWarningEffects))
      .min(1, "Choose at least one thing the matter could do."),
    keyDate: z.string().trim().optional(),
    notifiedBy: z.enum(["contractor", "project-manager"]),
    notifiedOn: z.iso.date(),
    owner: z.string().trim().min(2),
    action: z.string().trim().min(5, "Record the agreed action."),
    actionDue: z.iso.date(),
    status: z.enum(["open", "removed"]),
    removedOn: z.iso.date().optional(),
    linkedRiskId: z.string().trim().optional(),
  })
  .strict()
  .refine((value) => value.status === "open" || value.removedOn !== undefined, {
    message: "Record the date the matter was removed from the register.",
    path: ["removedOn"],
  });

export type EarlyWarning = z.infer<typeof earlyWarningSchema>;

export const earlyWarningRegisterRecordSchema = z.object({
  projectId: z.string().min(1),
  revision: z.number().int().positive(),
  issuedAt: z.iso.datetime(),
  warnings: z.array(earlyWarningSchema),
});

export type EarlyWarningRegisterRecord = z.infer<typeof earlyWarningRegisterRecordSchema>;

export function describeEffects(effects: readonly EarlyWarningEffect[]): string {
  const parts = effects.map((effect) => earlyWarningEffectLabel[effect]);
  if (parts.length <= 1) return parts.join("");
  return `${parts.slice(0, -1).join(", ")} or ${parts.at(-1)}`;
}

export function nextEarlyWarningId(warnings: readonly EarlyWarning[]): string {
  const max = warnings.reduce((highest, warning) => {
    const number = Number(warning.id.slice(3));
    return Number.isFinite(number) && number > highest ? number : highest;
  }, 0);
  return `EW-${String(max + 1).padStart(2, "0")}`;
}
