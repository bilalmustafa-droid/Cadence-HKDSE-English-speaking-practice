/**
 * Central brand config. Change these values to re-skin the whole product.
 * (Placeholder name for the prototype — swap for the client's brand.)
 */
export const BRAND = {
  name: "Cadence",
  shortName: "Cadence",
  tagline: "HKDSE English Speaking, mastered over time.",
  blurb:
    "Realistic 4-person exam rooms, an AI examiner that scores to DSE standards, and a progress profile that grows with every session.",
  // The differentiator headline vs. Sayo: continuity, not one-off practice.
  differentiator: "Every session builds one longitudinal profile.",
} as const;

export type Role = "student" | "teacher";
